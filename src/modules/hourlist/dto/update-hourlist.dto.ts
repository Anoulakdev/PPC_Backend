import { PartialType } from '@nestjs/mapped-types';
import { CreateHourlistDto } from './create-hourlist.dto';

export class UpdateHourlistDto extends PartialType(CreateHourlistDto) {}
