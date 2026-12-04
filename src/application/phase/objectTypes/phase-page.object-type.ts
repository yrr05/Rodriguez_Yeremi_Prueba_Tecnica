import { Field, Int, ObjectType } from '@nestjs/graphql';
import { PhaseObjectType } from './phase.object-type';

@ObjectType('PhasePage')
export class PhasePageObjectType {
  @Field(() => [PhaseObjectType])
  data: PhaseObjectType[];

  @Field(() => Int)
  count: number;
}
