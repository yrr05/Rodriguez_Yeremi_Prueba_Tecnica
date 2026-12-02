import { Field, Int, ObjectType } from '@nestjs/graphql';

import { ProjectObjectType } from './project.object-type';

@ObjectType('ProjectPage')
export class ProjectPageObjectType {
  @Field(() => [ProjectObjectType])
  data: ProjectObjectType[];

  @Field(() => Int)
  count: number;
}