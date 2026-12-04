import { ArgsType, Field, ID, Int } from '@nestjs/graphql';
import { IsEnum, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

import { PhaseStatus } from '../../../domain/phase/phase.enums';
import '../objectTypes/phase.graphql-enums';

@ArgsType()
export class FindPhasesArgs {
  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @Field(() => PhaseStatus, { nullable: true })
  @IsOptional()
  @IsEnum(PhaseStatus)
  status?: PhaseStatus;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  skip?: number;
}
