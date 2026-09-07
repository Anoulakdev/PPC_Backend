import { PrismaService } from '../../../prisma/prisma.service';
import { UpdateHourlistDto } from '../dto/update-hourlist.dto';
import { NotFoundException } from '@nestjs/common';

export async function updateHourList(
  prisma: PrismaService,
  id: number,
  updateHourlistDto: UpdateHourlistDto,
) {
  const hourlist = await prisma.hourList.findUnique({ where: { id } });
  if (!hourlist) throw new NotFoundException('hourlist not found');

  return prisma.hourList.update({
    where: { id },
    data: updateHourlistDto,
  });
}
