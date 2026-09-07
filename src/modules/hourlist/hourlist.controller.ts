import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { HourlistService } from './hourlist.service';
import { CreateHourlistDto } from './dto/create-hourlist.dto';
import { UpdateHourlistDto } from './dto/update-hourlist.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('hourlists')
export class HourlistController {
  constructor(private readonly hourlistService: HourlistService) {}

  @Post()
  @Roles(2)
  create(@Body() createHourlistDto: CreateHourlistDto) {
    return this.hourlistService.create(createHourlistDto);
  }

  @Get()
  @Roles(2)
  findAll() {
    return this.hourlistService.findAll();
  }

  @Get('selecthourlist')
  selectHourlist() {
    return this.hourlistService.selectHourlist();
  }

  @Get(':id')
  @Roles(2)
  findOne(@Param('id') id: string) {
    return this.hourlistService.findOne(+id);
  }

  @Put(':id')
  @Roles(2)
  update(
    @Param('id') id: string,
    @Body() updateHourlistDto: UpdateHourlistDto,
  ) {
    return this.hourlistService.update(+id, updateHourlistDto);
  }

  @Delete(':id')
  @Roles(2)
  remove(@Param('id') id: string) {
    return this.hourlistService.remove(+id);
  }
}
