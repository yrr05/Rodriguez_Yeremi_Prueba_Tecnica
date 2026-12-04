import { BadRequestException, ValidationPipe } from '@nestjs/common';

import type { Project } from '../../../domain/project/project.model';
import type { ProjectRepository } from '../../../domain/project/project.repository';
import { CreateProjectInput } from './create-project.input';
import { FindProjectsArgs } from './find-projects.args';
import { CreateProjectService } from '../services/create-project.service';
import { FindProjectsService } from '../services/find-projects.service';

describe('Project inputs with the HTTP validation settings', () => {
  const tenant = '11111111-1111-4111-8111-111111111111';
  const pipe = new ValidationPipe({ transform: true, whitelist: true });
  const repository = {
    create: jest.fn(async (project: Project) => project),
    findPage: jest.fn(async () => ({ data: [], count: 0 })),
    findById: jest.fn(async () => null),
    findDetails: jest.fn(async () => null),
    update: jest.fn(async () => false),
  } satisfies ProjectRepository;
  const createProject = new CreateProjectService(repository);
  const findProjects = new FindProjectsService(repository);

  beforeEach(() => jest.clearAllMocks());

  async function createThroughPipe(title: string) {
    const input = (await pipe.transform(
      { title },
      { type: 'body', metatype: CreateProjectInput },
    )) as CreateProjectInput;
    return createProject.run(tenant, input);
  }

  async function listThroughPipe(limit: number) {
    const args = (await pipe.transform(
      { limit },
      { type: 'query', metatype: FindProjectsArgs },
    )) as FindProjectsArgs;
    return findProjects.run(tenant, args);
  }

  it.each(['', '   '])('rejects title %j before writing', async (title) => {
    await expect(createThroughPipe(title)).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('trims a valid title and calls the repository', async () => {
    await createThroughPipe('  Web corporativa  ');
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Web corporativa', tenantId: tenant }),
    );
  });

  it.each([0, 51])('rejects limit %i before reading', async (limit) => {
    await expect(listThroughPipe(limit)).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.findPage).not.toHaveBeenCalled();
  });
});
