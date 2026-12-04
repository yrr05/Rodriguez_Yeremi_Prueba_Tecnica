import { GraphQLError } from 'graphql';

import type { Phase } from '../../../domain/phase/phase.model';
import type { PhaseRepository } from '../../../domain/phase/phase.repository';
import { PhaseStatus } from '../../../domain/phase/phase.enums';
import type { Project } from '../../../domain/project/project.model';
import type { ProjectRepository } from '../../../domain/project/project.repository';
import type { CreatePhaseInput } from '../inputTypes/create-phase.input';
import { CreatePhaseService } from './create-phase.service';

describe('CreatePhaseService', () => {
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

  const phaseRepository = {
    create: jest.fn(async (phase: Phase) => phase),
  };
  const projectRepository = {
    findById: jest.fn(async (_id: string, _tenantId: string): Promise<Project | null> => project),
  };
  const service = new CreatePhaseService(
    phaseRepository as unknown as PhaseRepository,
    projectRepository as unknown as ProjectRepository,
  );

  const input: CreatePhaseInput = {
    projectId,
    title: 'Análisis',
    order: 1,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    projectRepository.findById.mockResolvedValue(project);
    phaseRepository.create.mockImplementation(async (phase) => phase);
  });

  it('creates a phase for a project belonging to the tenant', async () => {
    const phaseId = await service.run(tenantId, input);

    expect(phaseId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(projectRepository.findById).toHaveBeenCalledWith(projectId, tenantId);
    expect(phaseRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        id: phaseId,
        tenantId,
        projectId,
        title: 'Análisis',
        order: 1,
        status: PhaseStatus.PENDING,
        deletedAt: null,
      }),
    );
  });

  it.each([undefined, 'not-a-uuid'])('rejects a missing or invalid tenant ID: %s', async (id) => {
    await expect(service.run(id, input)).rejects.toMatchObject({
      extensions: { code: 'TENANT_REQUIRED' },
    });
    expect(projectRepository.findById).not.toHaveBeenCalled();
    expect(phaseRepository.create).not.toHaveBeenCalled();
  });

  it('rejects a project that does not belong to the tenant', async () => {
    projectRepository.findById.mockResolvedValue(null);

    await expect(service.run(tenantId, input)).rejects.toMatchObject({
      extensions: { code: 'PROJECT_NOT_AVAILABLE' },
    });
    expect(phaseRepository.create).not.toHaveBeenCalled();
  });

  it('keeps an explicitly provided status', async () => {
    await service.run(tenantId, { ...input, status: PhaseStatus.IN_PROGRESS });

    expect(phaseRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: PhaseStatus.IN_PROGRESS }),
    );
  });
});
