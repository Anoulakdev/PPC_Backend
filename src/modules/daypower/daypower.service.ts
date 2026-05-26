import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateDaypowerDto } from './dto/create-daypower.dto';
import { UpdateDaypowerDto } from './dto/update-daypower.dto';
import { AuthUser } from '../../interfaces/auth-user.interface';
import { createDayPower } from './services/create';
import { findAllDayPower } from './services/findall';
import { findAdminDayPower } from './services/findadmin';
import { findOneDayPower } from './services/findone';
import { updateAcknowleged } from './services/updateAcknowleged';
import { updateRevise } from './services/updateRevise';
import { removeDayPower } from './services/remove';
import { findOneDayRevise } from './services/findoneDayRevise';
import { checkPowerDate } from './services/checkpowerdate';
import { findAllDocument } from './services/findalldocument';
import { findPower } from './services/findpower';
import { totalPowerDay } from './services/totalPowerDay';
import { totalPowerAll } from './services/totalPowerAll';
import { totalPowerDashboard } from './services/totalPowerDashboard';
import { totalChart } from './services/totalChart';
import { totalCharts } from './services/totalCharts';
import { findallNCC, invalidateNCC } from './services/findallNCC';
import { totalChartDate } from './services/totalChartDate';
import { GroupedCompanyItemsDTO } from './dto/daypower.dto';

@Injectable()
export class DaypowerService {
  constructor(private prisma: PrismaService) {}

  async create(user: AuthUser, createDaypowerDto: CreateDaypowerDto) {
    const result = await createDayPower(this.prisma, user, createDaypowerDto);
    invalidateNCC();
    return result;
  }

  findAll(user: AuthUser, powerId: number, startDate: string, endDate: string) {
    return findAllDayPower(this.prisma, user, powerId, startDate, endDate);
  }

  findAdmin(user: AuthUser, powerId: number, powerDate: string) {
    return findAdminDayPower(this.prisma, user, powerId, powerDate);
  }

  findAllDocument(
    user: AuthUser,
    powerId: number,
    startDate: string,
    endDate: string,
  ) {
    return findAllDocument(this.prisma, user, powerId, startDate, endDate);
  }

  findallNCC(
    powerDate: string,
    regionId?: number,
  ): Promise<GroupedCompanyItemsDTO[]> {
    return findallNCC(this.prisma, powerDate, regionId);
  }

  checkPowerDate(user: AuthUser, powerId: number, powerDate: string) {
    return checkPowerDate(this.prisma, user, powerId, powerDate);
  }

  findPower(powerId: number) {
    return findPower(this.prisma, powerId);
  }

  totalPowerDay(powerId: number) {
    return totalPowerDay(this.prisma, powerId);
  }

  totalPowerAll(user: AuthUser) {
    return totalPowerAll(this.prisma, user);
  }

  totalPowerDashboard(user: AuthUser) {
    return totalPowerDashboard(this.prisma, user);
  }

  totalChartDate(user: AuthUser, powerId: number, powerDate: string) {
    return totalChartDate(this.prisma, user, powerId, powerDate);
  }

  totalChart(
    user: AuthUser,
    powerId: number,
    startDate: string,
    endDate: string,
  ) {
    return totalChart(this.prisma, user, powerId, startDate, endDate);
  }

  totalCharts(
    user: AuthUser,
    powerId: number,
    startDate: string,
    endDate: string,
  ) {
    return totalCharts(this.prisma, user, powerId, startDate, endDate);
  }

  findOne(id: number) {
    return findOneDayPower(this.prisma, id);
  }

  findOneDayRevise(id: number) {
    return findOneDayRevise(this.prisma, id);
  }

  async updateAcknowleged(id: number, user: AuthUser) {
    const result = await updateAcknowleged(this.prisma, id, user);
    invalidateNCC();
    return result;
  }

  async updateRevise(
    id: number,
    user: AuthUser,
    updateDaypowerDto: UpdateDaypowerDto,
  ) {
    const result = await updateRevise(this.prisma, id, user, updateDaypowerDto);
    invalidateNCC();
    return result;
  }

  async remove(id: number) {
    const result = await removeDayPower(this.prisma, id);
    invalidateNCC();
    return result;
  }
}
