import { PrismaService } from '../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import * as moment from 'moment-timezone';

export async function findAllAdmin(
  prisma: PrismaService,
  page?: number,
  limit?: number,
  search?: string,
) {
  const where: Prisma.UserWhereInput = {
    roleId: {
      notIn: [1, 2],
    },
    ...(search
      ? {
          OR: [
            { firstname: { contains: search, mode: 'insensitive' } },
            { lastname: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const hasPagination = page !== undefined || limit !== undefined;
  const pageNumber = page !== undefined ? Math.max(1, Number(page) || 1) : 1;
  const limitNumber =
    limit !== undefined ? Math.max(1, Number(limit) || 10) : 10;
  const skip = (pageNumber - 1) * limitNumber;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      ...(hasPagination ? { skip, take: limitNumber } : {}),
      include: {
        role: true,
        company: true,
        powers: {
          select: {
            power: true,
          },
          orderBy: {
            powerId: 'asc',
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
  ]);

  const data = users.map((user) => {
    const safeUser = { ...user };
    delete (safeUser as Partial<typeof user>).password;

    return {
      ...safeUser,
      createdAt: moment(user.createdAt).tz('Asia/Vientiane').format(),
      updatedAt: moment(user.updatedAt).tz('Asia/Vientiane').format(),
    };
  });

  return {
    data,
    total,
    page: hasPagination ? pageNumber : 1,
    limit: hasPagination ? limitNumber : total,
    totalPages: hasPagination ? Math.ceil(total / limitNumber) : 1,
  };
}
