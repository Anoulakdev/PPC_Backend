/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { PrismaService } from '../../../prisma/prisma.service';
import { AuthUser } from '../../../interfaces/auth-user.interface';

type TurbineData = {
  hourly: number[];
  turbine: number;
};

export async function totalChart(
  prisma: PrismaService,
  user: AuthUser,
  powerId: number,
  startDate: string,
  endDate: string,
) {
  const where: any = {
    AND: [
      { decAcknow: true },
      { disAcknow: true },
      ...(user.roleId === 5 || user.roleId === 6
        ? [{ powerId: { in: user.powers } }]
        : []),
      ...(powerId ? [{ powerId: Number(powerId) }] : []),
      ...(startDate && endDate
        ? [
            {
              powerDate: {
                gte: new Date(`${startDate}T00:00:00+07:00`),
                lte: new Date(`${endDate}T23:59:59+07:00`),
              },
            },
          ]
        : []),
    ],
  };

  const daypowers = await prisma.dayPower.findMany({
    where,
    select: {
      powerId: true,
      power: {
        select: {
          hourListId: true,
        },
      },
      powerOriginal: {
        select: {
          originalTurbines: true,
        },
      },
      powerCurrent: {
        select: {
          currentTurbines: true,
        },
      },
    },
  });

  // 1. กรณีเลือกโรงไฟฟ้าเฉพาะแห่ง (Single Power Plant)
  // ให้แสดงผลตามความละเอียดจริงของโรงไฟฟ้านั้น (24, 48 หรือ 96 slots)
  if (powerId) {
    let hourListId = 1;
    let totalSlots = 24;

    if (daypowers.length > 0) {
      const dp = daypowers[0];
      const origTurbines = dp.powerOriginal?.originalTurbines as
        | TurbineData[]
        | undefined;
      const currTurbines = dp.powerCurrent?.currentTurbines as
        | TurbineData[]
        | undefined;

      const detectedLength =
        origTurbines?.[0]?.hourly?.length || currTurbines?.[0]?.hourly?.length;

      if (
        detectedLength === 48 ||
        detectedLength === 96 ||
        detectedLength === 24
      ) {
        totalSlots = detectedLength;
        hourListId = detectedLength === 96 ? 3 : detectedLength === 48 ? 2 : 1;
      } else {
        hourListId = dp.power?.hourListId || 1;
        totalSlots = hourListId === 3 ? 96 : hourListId === 2 ? 48 : 24;
      }
    } else {
      const power = await prisma.power.findUnique({
        where: { id: Number(powerId) },
        select: { hourListId: true },
      });
      hourListId = power?.hourListId || 1;
      totalSlots = hourListId === 3 ? 96 : hourListId === 2 ? 48 : 24;
    }

    const originalHourlySum: number[] = Array(totalSlots).fill(0);
    const currentHourlySum: number[] = Array(totalSlots).fill(0);

    for (const dp of daypowers) {
      const originalTurbines = dp.powerOriginal?.originalTurbines as
        | TurbineData[]
        | undefined;
      const currentTurbines = dp.powerCurrent?.currentTurbines as
        | TurbineData[]
        | undefined;

      originalTurbines?.forEach((turbine) => {
        turbine.hourly?.forEach((val, idx) => {
          if (idx < totalSlots) {
            originalHourlySum[idx] += Number(val) || 0;
          }
        });
      });

      currentTurbines?.forEach((turbine) => {
        turbine.hourly?.forEach((val, idx) => {
          if (idx < totalSlots) {
            currentHourlySum[idx] += Number(val) || 0;
          }
        });
      });
    }

    return {
      hourListId,
      totalSlots,
      originalHourlySum: originalHourlySum.map((v: number) =>
        Number(v.toFixed(2)),
      ),
      currentHourlySum: currentHourlySum.map((v: number) =>
        Number(v.toFixed(2)),
      ),
    };
  }

  // 2. กรณีเลือกดูภาพรวมทุกโรงไฟฟ้า (Select All Power)
  // ปรับสเกลข้อมูลของแต่ละโรงไฟฟ้าลงมาเป็นฐาน 24 ชั่วโมง (เฉลี่ยตามชั่วโมง) เพื่อให้รวมกำลังผลิตในแต่ละชั่วโมงเข้ากันได้อย่างถูกต้อง
  const originalHourlySum: number[] = Array(24).fill(0);
  const currentHourlySum: number[] = Array(24).fill(0);

  for (const dp of daypowers) {
    const origTurbines = dp.powerOriginal?.originalTurbines as
      | TurbineData[]
      | undefined;
    const currTurbines = dp.powerCurrent?.currentTurbines as
      | TurbineData[]
      | undefined;

    const plantSlots =
      origTurbines?.[0]?.hourly?.length ||
      currTurbines?.[0]?.hourly?.length ||
      (dp.power?.hourListId === 3 ? 96 : dp.power?.hourListId === 2 ? 48 : 24);

    const plantOrig: number[] = Array(plantSlots).fill(0);
    const plantCurr: number[] = Array(plantSlots).fill(0);

    origTurbines?.forEach((turbine) => {
      turbine.hourly?.forEach((val, idx) => {
        if (idx < plantSlots) {
          plantOrig[idx] += Number(val) || 0;
        }
      });
    });

    currTurbines?.forEach((turbine) => {
      turbine.hourly?.forEach((val, idx) => {
        if (idx < plantSlots) {
          plantCurr[idx] += Number(val) || 0;
        }
      });
    });

    const step = Math.max(1, Math.floor(plantSlots / 24));

    for (let h = 0; h < 24; h++) {
      let origSum = 0;
      let currSum = 0;
      for (let s = 0; s < step; s++) {
        const idx = h * step + s;
        origSum += plantOrig[idx] || 0;
        currSum += plantCurr[idx] || 0;
      }
      originalHourlySum[h] += origSum / step;
      currentHourlySum[h] += currSum / step;
    }
  }

  return {
    hourListId: 1,
    totalSlots: 24,
    originalHourlySum: originalHourlySum.map((v: number) =>
      Number(v.toFixed(2)),
    ),
    currentHourlySum: currentHourlySum.map((v: number) => Number(v.toFixed(2))),
  };
}
