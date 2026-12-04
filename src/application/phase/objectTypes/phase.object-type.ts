import { Field, GraphQLISODateTime, ID, Int, ObjectType } from '@nestjs/graphql';
import { PhaseStatus } from '../../../domain/phase/phase.enums';

import './phase.graphql-enums';

@ObjectType('Phase')
export class PhaseObjectType {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  tenantId: string;

  @Field(() => ID)
  projectId: string;

  @Field()
  title: string;

  @Field(() => Int)
  order: number;

  @Field(() => PhaseStatus)
  status: PhaseStatus;

  @Field(() => GraphQLISODateTime)
  createdAt: Date;

  @Field(() => GraphQLISODateTime)
  updatedAt: Date;
}
