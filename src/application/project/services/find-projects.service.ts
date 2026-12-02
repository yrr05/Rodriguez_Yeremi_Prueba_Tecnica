import { Inject, Injectable } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { GraphQLError } from 'graphql';

import { PROJECT_REPOSITORY } from '../../../domain/project/project.repository';
import type { ProjectRepository } from '../../../domain/project/project.repository';
import { ProjectPage } from '../../../domain/project/project.model';
import { FindProjectsArgs } from '../inputTypes/find-projects.args';

@Injectable()
export class FindProjectsService {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly projectRepository: ProjectRepository,
  ) {}

  run(tenantId: string | undefined, args: FindProjectsArgs): Promise<ProjectPage> {
    if (!tenantId || !isUUID(tenantId)) {
      throw new GraphQLError(
        'La cabecera x-tenant-id es obligatoria y debe contener un UUID válido.',
        { extensions: { code: 'TENANT_REQUIRED' } },
      );
    }

    return this.projectRepository.findPage(tenantId, {
      status: args.status,
      priority: args.priority,
      search: args.search?.trim(),
      limit: args.limit ?? 10,
      skip: args.skip ?? 0,
    });
  }
}