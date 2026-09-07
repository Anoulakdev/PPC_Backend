import { PrismaService } from '../../../prisma/prisma.service';

export async function findAllHourList(prisma: PrismaService) {
  return prisma.hourList.findMany({
    orderBy: {
      id: 'asc',
    },
  });
}
