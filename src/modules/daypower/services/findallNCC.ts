import { PrismaService } from '../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { Subject } from 'rxjs';

interface CombinedPowerOriginal {
  id: number;
  dayPowerId: number;
  totalPower: any;
  totalUnit: number;
  remark?: string | null;
  combinedHourlyOriginal: number[];
}

interface CombinedPowerCurrent {
  id: number;
  dayPowerId: number;
  totalPower: any;
  totalUnit: number;
  remark?: string | null;
  combinedHourlyCurrent: number[];
}

interface ItemResult {
  id: number;
  powerId: number;
  powerNo: string;
  powerDate: Date;
  decAcknowUserId: number | null;
  decAcknow: boolean;
  disAcknowUserId: number | null;
  disAcknow: boolean;
  decAcknowUser: {
    id: number;
    email: string;
    firstname: string;
    lastname: string;
  } | null;
  disAcknowUser: {
    id: number;
    email: string;
    firstname: string;
    lastname: string;
  } | null;
  power: {
    id: number;
    name: string;
    installCapacity: Prisma.Decimal | null;
    company: { id: number; name: string };
    regionId?: number | null;
    hourListId?: number | null;
  };
  powerOriginal: CombinedPowerOriginal | null;
  powerCurrent: CombinedPowerCurrent | null;
}

interface GroupedCompanyItems {
  companyId: number;
  companyName: string;
  items: ItemResult[];
}

// In-Memory Promise Memoization & Cache for high-performance scale
interface CacheEntry {
  promise: Promise<GroupedCompanyItems[]>;
  timestamp: number;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL = 3000; // 3 seconds cache TTL to coalesce interval queries

// Reactive Push-on-Demand event stream
export const nccUpdate$ = new Subject<void>();

export function invalidateNCC() {
  cache.clear();
  nccUpdate$.next();
}

export async function findallNCC(
  prisma: PrismaService,
  powerDate: string,
  regionId?: number,
): Promise<GroupedCompanyItems[]> {
  const cacheKey = `${powerDate}_${regionId ?? 'all'}`;
  const now = Date.now();
  const cached = cache.get(cacheKey);

  if (cached && now - cached.timestamp < CACHE_TTL) {
    return cached.promise;
  }

  const promise = (async () => {
    const where: Prisma.DayPowerWhereInput = {
      powerDate: new Date(powerDate),
    };

    if (regionId !== undefined && regionId !== null) {
      where.power = {
        is: {
          regionId: Number(regionId),
        },
      };
    }

    const data = await prisma.dayPower.findMany({
      where,
      select: {
        id: true,
        powerId: true,
        powerNo: true,
        powerDate: true,
        decAcknowUserId: true,
        decAcknow: true,
        disAcknowUserId: true,
        disAcknow: true,
        decAcknowUser: {
          select: {
            id: true,
            email: true,
            firstname: true,
            lastname: true,
          },
        },
        disAcknowUser: {
          select: {
            id: true,
            email: true,
            firstname: true,
            lastname: true,
          },
        },
        power: {
          select: {
            id: true,
            name: true,
            installCapacity: true,
            company: {
              select: { id: true, name: true },
            },
            regionId: true,
            hourListId: true,
          },
        },
        powerOriginal: true,
        powerCurrent: true,
      },
    });

    const transformed: ItemResult[] = data.map((item) => {
      const hourListId = item.power?.hourListId;
      const currentTurbines = (
        Array.isArray(item.powerCurrent?.currentTurbines)
          ? item.powerCurrent?.currentTurbines
          : undefined
      ) as Array<{ hourly: number[] }> | undefined;

      const originalTurbines = (
        Array.isArray(item.powerOriginal?.originalTurbines)
          ? item.powerOriginal?.originalTurbines
          : undefined
      ) as Array<{ hourly: number[] }> | undefined;

      const detectedLength =
        currentTurbines?.[0]?.hourly?.length ||
        originalTurbines?.[0]?.hourly?.length;

      let slotCount = 24;
      if (hourListId === 3) {
        slotCount = 96;
      } else if (hourListId === 2) {
        slotCount = 48;
      } else if (hourListId === 1) {
        slotCount = 24;
      } else if (
        detectedLength === 96 ||
        detectedLength === 48 ||
        detectedLength === 24
      ) {
        slotCount = detectedLength;
      }

      const combinedHourlyCurrent = Array<number>(slotCount).fill(0);
      if (currentTurbines) {
        currentTurbines.forEach((turbine) => {
          const hourlyData = turbine.hourly ?? [];
          for (let i = 0; i < slotCount; i++) {
            combinedHourlyCurrent[i] += Number(hourlyData[i] || 0);
          }
        });

        // ✅ Format to 2 decimals afterward
        for (let i = 0; i < slotCount; i++) {
          combinedHourlyCurrent[i] = Number(
            combinedHourlyCurrent[i].toFixed(2),
          );
        }
      }

      const combinedHourlyOriginal = Array<number>(slotCount).fill(0);
      if (originalTurbines) {
        originalTurbines.forEach((turbine) => {
          const hourlyData = turbine.hourly ?? [];
          for (let i = 0; i < slotCount; i++) {
            combinedHourlyOriginal[i] += Number(hourlyData[i] || 0);
          }
        });

        // ✅ Format to 2 decimals afterward
        for (let i = 0; i < slotCount; i++) {
          combinedHourlyOriginal[i] = Number(
            combinedHourlyOriginal[i].toFixed(2),
          );
        }
      }

      return {
        ...item,
        powerOriginal: item.powerOriginal
          ? {
              id: item.powerOriginal.id,
              dayPowerId: item.powerOriginal.dayPowerId,
              totalPower: item.powerOriginal.totalPower,
              totalUnit: item.powerOriginal.totalUnit,
              remark: item.powerOriginal.remark,
              combinedHourlyOriginal,
            }
          : null,
        powerCurrent: item.powerCurrent
          ? {
              id: item.powerCurrent.id,
              dayPowerId: item.powerCurrent.dayPowerId,
              totalPower: item.powerCurrent.totalPower,
              totalUnit: item.powerCurrent.totalUnit,
              remark: item.powerCurrent.remark,
              combinedHourlyCurrent,
            }
          : null,
      };
    });

    // ✅ ใช้ accumulator ที่มี type ชัดเจน
    const groupedByCompany: GroupedCompanyItems[] = Object.values(
      transformed.reduce<Record<number, GroupedCompanyItems>>((acc, item) => {
        const companyId = item.power.company.id;
        const companyName = item.power.company.name;

        if (!acc[companyId]) {
          acc[companyId] = {
            companyId,
            companyName,
            items: [],
          };
        }

        acc[companyId].items.push(item);
        return acc;
      }, {}),
    );

    return groupedByCompany;
  })();

  cache.set(cacheKey, {
    promise,
    timestamp: now,
  });

  return promise;
}
