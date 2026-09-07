import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

export async function findOneHourList(prisma: PrismaService, id: number) {
  const hourlist = await prisma.hourList.findUnique({ where: { id } });
  if (!hourlist) throw new NotFoundException('hourlist not found');
  return hourlist;
}
