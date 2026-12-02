import { Field, Int, ObjectType } from '@nestjs/graphql';
import { PhaseObjectType } from './phase.object-type';

@ObjectType()
export class PhasePageObjectType {
  @Field(() => [PhaseObjectType])
  data: PhaseObjectType[];

  @Field(() => Int)
  count: number;
}
