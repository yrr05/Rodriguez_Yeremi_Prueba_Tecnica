import {
  Args,
  Context,
  Query,
  Resolver,
} from '@nestjs/graphql';
import type { Request } from 'express';

import { FindProjectsArgs } from '../../../application/project/inputTypes/find-projects.args';
import { ProjectPageObjectType } from '../../../application/project/objectTypes/project-page.object-type';
import { FindProjectsService } from '../../../application/project/services/find-projects.service';
import { ProjectObjectType } from '../../../application/project/objectTypes/project.object-type';

interface ProjectsGraphQLContext {
  req: Request;
}

@Resolver(() => ProjectObjectType)
export class ProjectResolver {
  constructor(
    private readonly findProjectsService: FindProjectsService,
  ) {}

  @Query(() => ProjectPageObjectType, { name: 'projects' })
  projects(
    @Args() args: FindProjectsArgs,
    @Context() context: ProjectsGraphQLContext,
  ) {
    const header = context.req.headers['x-tenant-id'];
    const tenantId = typeof header === 'string' ? header : undefined;

    return this.findProjectsService.run(tenantId, args);
  }
}