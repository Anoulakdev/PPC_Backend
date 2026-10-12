/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { PrismaService } from '../../../prisma/prisma.service';
import { AuthUser } from '../../../interfaces/auth-user.interface';
import * as moment from 'moment-timezone';

export async function dayPower(
  prisma: PrismaService,
  user: AuthUser,
  powerId: number,
  startDate: string,
  endDate: string,
) {
  const where: any = {
    AND: [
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

  const [daypowers, dayReports] = await Promise.all([
    prisma.dayPower.findMany({
      where,
      orderBy: { powerDate: 'asc' },
      include: {
        createdByUser: {
          select: {
            id: true,
            email: true,
            firstname: true,
            lastname: true,
          },
        },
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
            fuelId: true,
            hourListId: true,
            company: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        powerOriginal: true,
        powerCurrent: true,
      },
    }),
    prisma.dayReport.findMany({
      where,
      select: {
        powerId: true,
        powerDate: true,
        dayReportCurrents: {
          select: {
            netEnergyOutput: true,
          },
        },
      },
    }),
  ]);

  const reportMap = new Map<string, (typeof dayReports)[number]>();
  for (const report of dayReports) {
    const dateStr = moment(report.powerDate)
      .tz('Asia/Vientiane')
      .format('YYYY-MM-DD');
    const key = `${report.powerId}_${dateStr}`;
    reportMap.set(key, report);
  }

  return daypowers.map((daypower) => {
    const powerDate = moment(daypower.powerDate)
      .tz('Asia/Vientiane')
      .format('YYYY-MM-DD');
    const key = `${daypower.powerId}_${powerDate}`;
    const matchingReport = reportMap.get(key);
    const netEnergyOutput =
      matchingReport?.dayReportCurrents?.[0]?.netEnergyOutput ?? null;

    return {
      ...daypower,
      netEnergyOutput,
      decAcknowAt: daypower.decAcknowAt
        ? moment(daypower.decAcknowAt).tz('Asia/Vientiane').format()
        : null,
      disAcknowAt: daypower.disAcknowAt
        ? moment(daypower.disAcknowAt).tz('Asia/Vientiane').format()
        : null,
      powerDate,
      createdAt: moment(daypower.createdAt).tz('Asia/Vientiane').format(),
      updatedAt: moment(daypower.updatedAt).tz('Asia/Vientiane').format(),
    };
  });
}
