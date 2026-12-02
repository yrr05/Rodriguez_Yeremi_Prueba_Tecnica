import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { GraphQLError } from 'graphql';

import type { CreateProjectInput } from '../inputTypes/create-project.input';
import { PROJECT_REPOSITORY } from '../../../domain/project/project.repository';
import type { ProjectRepository } from '../../../domain/project/project.repository';
import type { Project } from '../../../domain/project/project.model';
import { ProjectPriority, ProjectStatus } from '../../../domain/project/project.enums';

@Injectable()
export class CreateProjectService {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly projectRepository: ProjectRepository,
  ) {}

  async run(tenantId: string | undefined, input: CreateProjectInput): Promise<string> {
    if (!tenantId || !isUUID(tenantId)) {
      throw new GraphQLError(
        'La cabecera x-tenant-id es obligatoria y debe contener un UUID válido.',
        { extensions: { code: 'TENANT_REQUIRED' } },
      );
    }

    const now = new Date();
    const project: Project = {
      id: randomUUID(),
      tenantId,
      title: input.title,
      description: input.description ?? null,
      status: input.status ?? ProjectStatus.PLANNED,
      priority: input.priority ?? ProjectPriority.MEDIUM,
      createdAt: now,
      updatedAt: now,
    };

    const createdProject = await this.projectRepository.create(project);
    return createdProject.id;
  }
}
