import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { ExpressContextFunctionArgument } from '@as-integrations/express5';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { GraphQLModule } from '@nestjs/graphql';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import '../src/application/project/objectTypes/project.graphql-enums';
import { CreateProjectService } from '../src/application/project/services/create-project.service';
import { DeleteProjectService } from '../src/application/project/services/delete-project.service';
import { FindProjectService } from '../src/application/project/services/find-project.service';
import { FindProjectsService } from '../src/application/project/services/find-projects.service';
import { UpdateProjectService } from '../src/application/project/services/update-project.service';
import type { Project } from '../src/domain/project/project.model';
import { PhaseStatus } from '../src/domain/phase/phase.enums';
import { PROJECT_REPOSITORY } from '../src/domain/project/project.repository';
import { ProjectPriority, ProjectStatus } from '../src/domain/project/project.enums';
import {
  PROJECT_ARCHIVE_UNIT_OF_WORK,
  type ProjectArchiveTransaction,
} from '../src/domain/project/project-archive.unit-of-work';
import { ProjectResolver } from '../src/infrastructure/project/resolvers/project.resolver';

describe('Project archive GraphQL API (e2e)', () => {
  const tenantId = '11111111-1111-4111-8111-111111111111';
  const projectId = 'ee69de33-a0ad-4700-a639-aecf0f700724';
  const project: Project = {
    id: projectId,
    tenantId,
    title: 'Proyecto de prueba',
    description: null,
    status: ProjectStatus.PLANNED,
    priority: ProjectPriority.MEDIUM,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  let app: INestApplication;
  const transaction = {
    findActiveProject: jest.fn(async () => project),
    archiveProject: jest.fn(async () => true),
    archiveActivePhases: jest.fn(async () => undefined),
  };
  const phase = {
    id: 'a53dfaff-8444-4888-8ee8-ab628645f8aa',
    projectId,
    tenantId,
    title: 'Diseño',
    order: 0,
    status: PhaseStatus.PENDING,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    deletedAt: null,
  };
  const repository = {
    findDetails: jest.fn(async (_id: string, _tenant: string) => ({ ...project, phases: [phase] })),
    update: jest.fn(async (_id: string, _tenant: string, _changes: Partial<Project>) => true),
  };
  const archiveUnitOfWork = {
    run: jest.fn(async (operation: (tx: ProjectArchiveTransaction) => Promise<string>) =>
      operation(transaction as unknown as ProjectArchiveTransaction),
    ),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        GraphQLModule.forRoot<ApolloDriverConfig>({
          driver: ApolloDriver,
          autoSchemaFile: true,
          graphiql: false,
          context: ({ req, res }: ExpressContextFunctionArgument) => ({ req, res }),
        }),
      ],
      providers: [
        ProjectResolver,
        DeleteProjectService,
        UpdateProjectService,
        { provide: PROJECT_REPOSITORY, useValue: repository },
        { provide: CreateProjectService, useValue: { run: jest.fn() } },
        FindProjectService,
        { provide: FindProjectsService, useValue: { run: jest.fn(async () => ({ data: [project], count: 1 })) } },
        { provide: PROJECT_ARCHIVE_UNIT_OF_WORK, useValue: archiveUnitOfWork },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useLogger(false);
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    transaction.findActiveProject.mockResolvedValue(project);
    transaction.archiveProject.mockResolvedValue(true);
    transaction.archiveActivePhases.mockResolvedValue(undefined);
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns phases for project details and an empty phase list for summaries', async () => {
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .set('x-tenant-id', tenantId)
      .send({ query: `{
        project(id: "${projectId}") { phases { id order } }
        projects { data { phases { id } } }
      }` });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data).toEqual({
      project: { phases: [{ id: phase.id, order: 0 }] },
      projects: { data: [{ phases: [] }] },
    });
    expect(repository.findDetails).toHaveBeenCalledWith(projectId, tenantId);
  });

  it('updates only fields explicitly supplied and can clear the description', async () => {
    const graphql = (input: string) =>
      request(app.getHttpServer()).post('/graphql').set('x-tenant-id', tenantId)
        .send({ query: `mutation { updateProject(input: { id: "${projectId}" ${input} }) }` });

    const empty = await graphql('');
    expect(empty.body.errors[0].extensions.code).toBe('VALIDATION_ERROR');
    expect(repository.update).not.toHaveBeenCalled();

    const reply = await graphql('title: " Nuevo título ", description: null');
    expect(reply.body.errors).toBeUndefined();
    expect(reply.body.data.updateProject).toBe(projectId);
    expect(repository.update).toHaveBeenCalledWith(
      projectId, tenantId, { title: 'Nuevo título', description: null },
    );
  });

  it('exposes deleteProject and returns the archived project ID', async () => {
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .set('x-tenant-id', tenantId)
      .send({ query: `mutation { deleteProject(id: "${projectId}") }` });

    expect(response.status).toBe(200);
    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.deleteProject).toBe(projectId);
    expect(transaction.archiveProject).toHaveBeenCalled();
    expect(transaction.archiveActivePhases).toHaveBeenCalled();
  });
});
