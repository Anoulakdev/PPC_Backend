import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import * as moment from 'moment-timezone';

const ZONE = 'Asia/Vientiane';

const getISOWeeksInYear = (year: number): number => {
  return moment.tz({ year, month: 0, day: 4 }, ZONE).isoWeeksInYear();
};

const calculateISOWeekDates = (week: number, year: number) => {
  const base = moment.tz({ year, month: 0, day: 4 }, ZONE); // 4 ม.ค. อยู่ใน ISO Week 1 ของปีนั้นเสมอ
  const monday = base.clone().isoWeek(week).startOf('isoWeek').startOf('day');
  const sunday = monday.clone().add(6, 'days').endOf('day');

  return {
    startDate: new Date(monday.format('YYYY-MM-DD')),
    endDate: new Date(sunday.format('YYYY-MM-DD')),
  };
};

export async function fixWeekDates(
  prisma: PrismaService,
  sYear?: string,
  sWeek?: string,
) {
  let normalizedYear: string | undefined;
  let normalizedWeek: string | undefined;
  let parsedYear: number | undefined;

  if (sYear !== undefined && sYear !== '') {
    const trimmed = String(sYear).trim();
    if (!/^\d{4}$/.test(trimmed)) {
      throw new BadRequestException(`Invalid sYear: ${sYear}`);
    }
    const yearNum = Number(trimmed);
    if (yearNum < 1900 || yearNum > 2100) {
      throw new BadRequestException(`Invalid sYear: ${sYear}`);
    }
    parsedYear = yearNum;
    normalizedYear = trimmed;
  }

  if (sWeek !== undefined && sWeek !== '') {
    const trimmed = String(sWeek).trim();
    if (!/^\d{1,2}$/.test(trimmed)) {
      throw new BadRequestException(`Invalid sWeek: ${sWeek}`);
    }
    const weekNum = Number(trimmed);
    const maxWeeks = parsedYear ? getISOWeeksInYear(parsedYear) : 53;
    if (weekNum < 1 || weekNum > maxWeeks) {
      throw new BadRequestException(
        parsedYear
          ? `Invalid sWeek ${weekNum} for year ${parsedYear} (valid range: 1-${maxWeeks})`
          : `Invalid sWeek: ${sWeek}`,
      );
    }
    normalizedWeek = String(weekNum).padStart(2, '0');
  }

  const records = await prisma.weekPower.findMany({
    where: {
      ...(normalizedYear ? { sYear: normalizedYear } : {}),
      ...(normalizedWeek ? { sWeek: normalizedWeek } : {}),
    },
    select: {
      id: true,
      powerId: true,
      sYear: true,
      sWeek: true,
      startDate: true,
      endDate: true,
    },
    orderBy: [{ sYear: 'asc' }, { sWeek: 'asc' }, { id: 'asc' }],
  });

  // Cache ผลคำนวณต่อ (year, week) เพื่อไม่ต้องสร้าง moment ซ้ำหลายรอบ
  const dateCache = new Map<string, { startDate: Date; endDate: Date }>();
  const maxWeeksCache = new Map<number, number>();

  // จัดกลุ่ม id ที่ต้องอัปเดตตาม (year, week) เพื่อยิง updateMany ครั้งเดียวต่อกลุ่ม
  const groupedUpdates = new Map<
    string,
    { ids: number[]; startDate: Date; endDate: Date }
  >();

  const updatedDetails: {
    id: number;
    powerId: number;
    sYear: string;
    sWeek: string;
    oldStartDate: Date | null;
    oldEndDate: Date | null;
    startDate: Date;
    endDate: Date;
  }[] = [];

  const skipped: {
    id: number;
    sYear: string;
    sWeek: string;
    reason: string;
  }[] = [];

  for (const record of records) {
    const yearStr = record.sYear?.trim() ?? '';
    const weekStr = record.sWeek?.trim() ?? '';

    if (!/^\d{4}$/.test(yearStr) || !/^\d{1,2}$/.test(weekStr)) {
      skipped.push({
        id: record.id,
        sYear: record.sYear,
        sWeek: record.sWeek,
        reason: 'Invalid sYear or sWeek format',
      });
      continue;
    }

    const yearNum = Number(yearStr);
    const weekNum = Number(weekStr);

    if (yearNum < 1900 || yearNum > 2100) {
      skipped.push({
        id: record.id,
        sYear: record.sYear,
        sWeek: record.sWeek,
        reason: 'sYear out of valid range',
      });
      continue;
    }

    let maxWeeks = maxWeeksCache.get(yearNum);
    if (maxWeeks === undefined) {
      maxWeeks = getISOWeeksInYear(yearNum);
      maxWeeksCache.set(yearNum, maxWeeks);
    }

    if (weekNum < 1 || weekNum > maxWeeks) {
      skipped.push({
        id: record.id,
        sYear: record.sYear,
        sWeek: record.sWeek,
        reason: `sWeek ${weekNum} out of range (1-${maxWeeks}) for year ${yearNum}`,
      });
      continue;
    }

    const cacheKey = `${yearNum}-${weekNum}`;
    let expected = dateCache.get(cacheKey);
    if (!expected) {
      expected = calculateISOWeekDates(weekNum, yearNum);
      dateCache.set(cacheKey, expected);
    }

    const isSameStart =
      record.startDate?.getTime() === expected.startDate.getTime();
    const isSameEnd = record.endDate?.getTime() === expected.endDate.getTime();

    if (!isSameStart || !isSameEnd) {
      let group = groupedUpdates.get(cacheKey);
      if (!group) {
        group = {
          ids: [],
          startDate: expected.startDate,
          endDate: expected.endDate,
        };
        groupedUpdates.set(cacheKey, group);
      }
      group.ids.push(record.id);

      updatedDetails.push({
        id: record.id,
        powerId: record.powerId,
        sYear: record.sYear,
        sWeek: record.sWeek,
        oldStartDate: record.startDate,
        oldEndDate: record.endDate,
        startDate: expected.startDate,
        endDate: expected.endDate,
      });
    }
  }

  if (groupedUpdates.size > 0) {
    await prisma.$transaction(
      Array.from(groupedUpdates.values()).map((group) =>
        prisma.weekPower.updateMany({
          where: { id: { in: group.ids } },
          data: {
            startDate: group.startDate,
            endDate: group.endDate,
          },
        }),
      ),
    );
  }

  return {
    message:
      updatedDetails.length > 0
        ? `Updated ${updatedDetails.length} week power record(s) successfully.`
        : 'All checked records already have valid startDate and endDate.',
    filter: {
      sYear: normalizedYear ?? null,
      sWeek: normalizedWeek ?? null,
    },
    checked: records.length,
    updatedCount: updatedDetails.length,
    skippedCount: skipped.length,
    updated: updatedDetails,
    ...(skipped.length > 0 ? { skipped } : {}),
  };
}
