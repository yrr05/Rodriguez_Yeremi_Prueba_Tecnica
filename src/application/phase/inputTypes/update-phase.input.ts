import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsString, IsUUID, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';

import { PhaseStatus } from '../../../domain/phase/phase.enums';
import '../objectTypes/phase.graphql-enums';

@InputType()
export class UpdatePhaseInput {
  @Field(() => ID)
  @IsUUID()
  id: string;

  @Field(() => String, { nullable: true })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  title?: string;

  @Field(() => Int, { nullable: true })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  order?: number;

  @Field(() => PhaseStatus, { nullable: true })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(PhaseStatus)
  status?: PhaseStatus;

  @Field(() => ID, { nullable: true })
  @ValidateIf((_object, value) => value !== undefined)
  @IsUUID()
  projectId?: string;
}
