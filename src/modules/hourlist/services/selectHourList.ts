import { PrismaService } from '../../../prisma/prisma.service';

export async function selectHourList(prisma: PrismaService) {
  return prisma.hourList.findMany({
    orderBy: {
      id: 'asc',
    },
  });
}
