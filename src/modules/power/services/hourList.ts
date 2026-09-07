import { PrismaService } from '../../../prisma/prisma.service';

export async function updateHourList(prisma: PrismaService) {
  return await prisma.power.updateMany({
    data: {
      hourListId: 1,
    },
  });
}
