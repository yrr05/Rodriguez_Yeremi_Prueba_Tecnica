import { Field, InputType, Int } from '@nestjs/graphql';
import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, MaxLength, Min, MinLength } from 'class-validator';
import { PhaseStatus } from '../../../domain/phase/phase.enums';

@InputType()
export class CreatePhaseInput {
  @Field(() => String)
  @IsUUID()
  projectId: string;

  @Field()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  title: string;

  @Field(() => Int, { defaultValue: 0 })
  @IsInt()
  @Min(0)
  order = 0;

  @Field(() => PhaseStatus, { nullable: true })
  @IsOptional()
  @IsEnum(PhaseStatus)
  status?: PhaseStatus;
}
