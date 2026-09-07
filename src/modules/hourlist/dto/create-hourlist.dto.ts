import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateHourlistDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  code?: string;
}
