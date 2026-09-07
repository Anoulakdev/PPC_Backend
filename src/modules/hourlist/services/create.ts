import { PrismaService } from '../../../prisma/prisma.service';
import { CreateHourlistDto } from '../dto/create-hourlist.dto';

export async function createHourList(
  prisma: PrismaService,
  createHourlistDto: CreateHourlistDto,
) {
  return prisma.hourList.create({
    data: createHourlistDto,
  });
}
