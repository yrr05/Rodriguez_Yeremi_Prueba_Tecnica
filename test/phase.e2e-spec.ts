import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { ExpressContextFunctionArgument } from '@as-integrations/express5';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Test, TestingModule } from '@nestjs/testing';
import { GraphQLModule, Query, Resolver } from '@nestjs/graphql';
import request from 'supertest';

import '../src/application/phase/objectTypes/phase.graphql-enums';
import { CreatePhaseService } from '../src/application/phase/services/create-phase.service';
import { DeletePhaseService } from '../src/application/phase/services/delete-phase.service';
import { FindPhaseService } from '../src/application/phase/services/find-phase.service';
import { FindPhasesService } from '../src/application/phase/services/find-phases.service';
import { UpdatePhaseService } from '../src/application/phase/services/update-phase.service';
import type { Phase } from '../src/domain/phase/phase.model';
import { PHASE_REPOSITORY } from '../src/domain/phase/phase.repository';
import { PhaseStatus } from '../src/domain/phase/phase.enums';
import type { Project } from '../src/domain/project/project.model';
import { PROJECT_REPOSITORY } from '../src/domain/project/project.repository';
import { PhaseResolver } from '../src/infrastructure/phase/resolvers/phase.resolver';

@Resolver()
class TestQueryResolver {
  @Query(() => Boolean)
  health(): boolean {
    return true;
  }
}

describe('Phase GraphQL API (e2e)', () => {
  const tenantId = '11111111-1111-4111-8111-111111111111';
  const projectId = 'ee69de33-a0ad-4700-a639-aecf0f700724';
  const project: Project = {
    id: projectId,
    tenantId,
    title: 'Proyecto de prueba',
    description: null,
    status: 'PLANNED' as Project['status'],
    priority: 'MEDIUM' as Project['priority'],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  let app: INestApplication;
  let savedPhase: Phase | undefined;

  const phaseRepository = {
    create: jest.fn(async (phase: Phase) => {
      savedPhase = phase;
      return phase;
    }),
    findPage: jest.fn(async (_tenant: string, _args: unknown) => ({
      data: savedPhase ? [savedPhase] : [],
      count: savedPhase ? 1 : 0,
    })),
    findById: jest.fn(async (id: string, tenant: string) =>
      savedPhase?.id === id && savedPhase.tenantId === tenant ? savedPhase : null,
    ),
    update: jest.fn(async (_id: string, _tenant: string, _changes: Partial<Phase>) => true),
    softDelete: jest.fn(async (_id: string, _tenant: string) => true),
  };
  const projectRepository = {
    findById: jest.fn(async (id: string, requestedTenantId: string) =>
      id === projectId && requestedTenantId === tenantId ? project : null,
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
        TestQueryResolver,
        PhaseResolver,
        CreatePhaseService,
        DeletePhaseService,
        FindPhaseService,
        FindPhasesService,
        UpdatePhaseService,
        { provide: PHASE_REPOSITORY, useValue: phaseRepository },
        { provide: PROJECT_REPOSITORY, useValue: projectRepository },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useLogger(false);
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    await app.init();
  });

  beforeEach(() => {
    savedPhase = undefined;
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates a phase through GraphQL and returns its ID', async () => {
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .set('x-tenant-id', tenantId)
      .send({
        query: `mutation {
          createPhase(input: { projectId: "${projectId}", title: "Análisis", order: 1 })
        }`,
      });

    expect(response.status).toBe(200);
    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.createPhase).toBe(savedPhase?.id);
    expect(savedPhase).toEqual(
      expect.objectContaining({
        tenantId,
        projectId,
        title: 'Análisis',
        order: 1,
        status: PhaseStatus.PENDING,
      }),
    );
  });

  it('exposes phase reads and passes pagination, isolation and edits to the repository', async () => {
    const id = 'a53dfaff-8444-4888-8ee8-ab628645f8aa';
    const otherTenant = '22222222-2222-4222-8222-222222222222';
    const destination = '5dd82e5a-93bc-403b-b360-770a3b8f429c';
    savedPhase = {
      id,
      projectId,
      tenantId,
      title: 'Diseño',
      order: 0,
      status: PhaseStatus.PENDING,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      deletedAt: null,
    };

    const graphql = (query: string, tenant = tenantId) =>
      request(app.getHttpServer()).post('/graphql').set('x-tenant-id', tenant).send({ query });

    const reads = await graphql(`{
      phase(id: "${id}") { id title }
      phases(projectId: "${projectId}", status: PENDING, limit: 1) { count data { id } }
    }`);
    expect(reads.body.errors).toBeUndefined();
    expect(reads.body.data).toEqual({ phase: { id, title: 'Diseño' }, phases: { count: 1, data: [{ id }] } });
    expect(phaseRepository.findPage).toHaveBeenCalledWith(
      tenantId, { projectId, status: PhaseStatus.PENDING, limit: 1, skip: 0 },
    );

    const hidden = await graphql(`{ phase(id: "${id}") { id } }`, otherTenant);
    expect(hidden.body.errors[0].extensions.code).toBe('PHASE_NOT_FOUND');

    const unavailable = await graphql(`mutation { updatePhase(input: { id: "${id}", projectId: "${destination}" }) }`);
    expect(unavailable.body.errors[0].extensions.code).toBe('PROJECT_NOT_AVAILABLE');
    expect(phaseRepository.update).not.toHaveBeenCalled();

    const update = await graphql(`mutation { updatePhase(input: { id: "${id}", title: " Diseño final ", order: 0 }) }`);
    expect(update.body.errors).toBeUndefined();
    expect(update.body.data.updatePhase).toBe(id);
    expect(phaseRepository.update).toHaveBeenCalledWith(id, tenantId, { title: 'Diseño final', order: 0 });

    const deletion = await graphql(`mutation { deletePhase(id: "${id}") }`);
    expect(deletion.body.errors).toBeUndefined();
    expect(deletion.body.data.deletePhase).toBe(id);
    expect(phaseRepository.softDelete).toHaveBeenCalledWith(id, tenantId);
  });

  it('returns a GraphQL error when the tenant header is missing', async () => {
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({
        query: `mutation {
          createPhase(input: { projectId: "${projectId}", title: "Análisis", order: 1 })
        }`,
      });

    expect(response.status).toBe(200);
    expect(response.body.errors[0].extensions.code).toBe('TENANT_REQUIRED');
    expect(phaseRepository.create).not.toHaveBeenCalled();
  });
});
