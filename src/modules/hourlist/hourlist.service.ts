import { Injectable } from '@nestjs/common';
import { CreateHourlistDto } from './dto/create-hourlist.dto';
import { UpdateHourlistDto } from './dto/update-hourlist.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { createHourList } from './services/create';
import { findAllHourList } from './services/findall';
import { findOneHourList } from './services/findone';
import { updateHourList } from './services/update';
import { removeHourList } from './services/remove';
import { selectHourList } from './services/selectHourList';

@Injectable()
export class HourlistService {
  constructor(private prisma: PrismaService) {}

  create(createHourlistDto: CreateHourlistDto) {
    return createHourList(this.prisma, createHourlistDto);
  }

  findAll() {
    return findAllHourList(this.prisma);
  }

  selectHourlist() {
    return selectHourList(this.prisma);
  }

  findOne(id: number) {
    return findOneHourList(this.prisma, id);
  }

  update(id: number, updateHourlistDto: UpdateHourlistDto) {
    return updateHourList(this.prisma, id, updateHourlistDto);
  }

  remove(id: number) {
    return removeHourList(this.prisma, id);
  }
}
