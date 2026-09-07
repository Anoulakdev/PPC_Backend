import { PrismaService } from '../../../prisma/prisma.service';
import { HttpStatus, NotFoundException } from '@nestjs/common';

export async function removeHourList(prisma: PrismaService, id: number) {
  const hourlist = await prisma.hourList.findUnique({ where: { id } });
  if (!hourlist) throw new NotFoundException('hourlist not found');

  await prisma.hourList.delete({ where: { id } });
  return {
    statusCode: HttpStatus.OK,
    message: 'hourlist deleted successfully',
  };
}
