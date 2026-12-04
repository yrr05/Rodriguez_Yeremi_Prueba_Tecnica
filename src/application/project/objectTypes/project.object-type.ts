import {
  Field,
  GraphQLISODateTime,
  ID,
  ObjectType,
} from '@nestjs/graphql';

import {
  ProjectPriority,
  ProjectStatus,
} from '../../../domain/project/project.enums';

import { PhaseObjectType } from '../../phase/objectTypes/phase.object-type';
import './project.graphql-enums';

@ObjectType('Project')
export class ProjectObjectType {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  tenantId: string;

  @Field()
  title: string;

  @Field(() => String, { nullable: true })
  description: string | null;

  @Field(() => ProjectStatus)
  status: ProjectStatus;

  @Field(() => ProjectPriority)
  priority: ProjectPriority;

  @Field(() => GraphQLISODateTime)
  createdAt: Date;

  @Field(() => GraphQLISODateTime)
  updatedAt: Date;

  @Field(() => [PhaseObjectType])
  phases?: PhaseObjectType[];
}