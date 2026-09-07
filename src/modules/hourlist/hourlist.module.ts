import { Module } from '@nestjs/common';
import { HourlistService } from './hourlist.service';
import { HourlistController } from './hourlist.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [HourlistController],
  providers: [HourlistService, PrismaService],
})
export class HourlistModule {}
