import { Args, Context, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';

import { CreateProjectInput } from '../../../application/project/inputTypes/create-project.input';
import { FindProjectsArgs } from '../../../application/project/inputTypes/find-projects.args';
import { ProjectPageObjectType } from '../../../application/project/objectTypes/project-page.object-type';
import { ProjectObjectType } from '../../../application/project/objectTypes/project.object-type';
import { CreateProjectService } from '../../../application/project/services/create-project.service';
import { FindProjectService } from '../../../application/project/services/find-project.service';
import { FindProjectsService } from '../../../application/project/services/find-projects.service';

interface ProjectsGraphQLContext {
  req: Request;
}

@Resolver(() => ProjectObjectType)
export class ProjectResolver {
  constructor(
    private readonly findProjectsService: FindProjectsService,
    private readonly findProjectService: FindProjectService,
    private readonly createProjectService: CreateProjectService,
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

  @Query(() => ProjectObjectType, { name: 'project' })
  project(
    @Args('id', { type: () => ID }) id: string,
    @Context() context: ProjectsGraphQLContext,
  ) {
    const header = context.req.headers['x-tenant-id'];
    const tenantId = typeof header === 'string' ? header : undefined;

    return this.findProjectService.run(tenantId, id);
  }

  @Mutation(() => ID, { name: 'createProject' })
  createProject(
    @Args('input') input: CreateProjectInput,
    @Context() context: ProjectsGraphQLContext,
  ) {
    const header = context.req.headers['x-tenant-id'];
    const tenantId = typeof header === 'string' ? header : undefined;

    return this.createProjectService.run(tenantId, input);
  }
}
