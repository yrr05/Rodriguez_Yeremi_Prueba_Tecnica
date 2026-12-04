import type { Project } from '../../../domain/project/project.model';
import type {
  ProjectArchiveTransaction,
  ProjectArchiveUnitOfWork,
} from '../../../domain/project/project-archive.unit-of-work';
import { ProjectPriority, ProjectStatus } from '../../../domain/project/project.enums';
import { DeleteProjectService } from './delete-project.service';

describe('DeleteProjectService', () => {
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
  const transaction = {
    findActiveProject: jest.fn(
      async (_id: string, _requestedTenantId: string): Promise<Project | null> => project,
    ),
    archiveProject: jest.fn(
      async (_id: string, _requestedTenantId: string, _archivedAt: Date): Promise<boolean> =>
        true,
    ),
    archiveActivePhases: jest.fn(
      async (_projectId: string, _requestedTenantId: string, _archivedAt: Date): Promise<void> =>
        undefined,
    ),
  };
  const unitOfWork = {
    run: jest.fn(async (operation: (tx: ProjectArchiveTransaction) => Promise<string>) =>
      operation(transaction as unknown as ProjectArchiveTransaction),
    ),
  };
  const service = new DeleteProjectService(
    unitOfWork as unknown as ProjectArchiveUnitOfWork,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    transaction.findActiveProject.mockResolvedValue(project);
    transaction.archiveProject.mockResolvedValue(true);
    transaction.archiveActivePhases.mockResolvedValue(undefined);
  });

  it('rejects an absent project without archiving it or its phases', async () => {
    transaction.findActiveProject.mockResolvedValue(null);

    await expect(service.run(tenantId, projectId)).rejects.toMatchObject({
      extensions: { code: 'PROJECT_NOT_FOUND' },
    });
    expect(transaction.archiveProject).not.toHaveBeenCalled();
    expect(transaction.archiveActivePhases).not.toHaveBeenCalled();
  });

  it('archives the project and its active phases inside one unit of work', async () => {
    const result = await service.run(tenantId, projectId);
    const projectArchiveDate = transaction.archiveProject.mock.calls[0][2];
    const phasesArchiveDate = transaction.archiveActivePhases.mock.calls[0][2];

    expect(result).toBe(projectId);
    expect(unitOfWork.run).toHaveBeenCalledTimes(1);
    expect(transaction.archiveProject).toHaveBeenCalledWith(
      projectId,
      tenantId,
      expect.any(Date),
    );
    expect(transaction.archiveActivePhases).toHaveBeenCalledWith(
      projectId,
      tenantId,
      projectArchiveDate,
    );
    expect(phasesArchiveDate).toBe(projectArchiveDate);
  });

  it('propagates a phase archival failure so the transaction can roll back', async () => {
    const failure = new Error('No se pudieron archivar las fases');
    transaction.archiveActivePhases.mockRejectedValue(failure);

    await expect(service.run(tenantId, projectId)).rejects.toBe(failure);
    expect(transaction.archiveProject).toHaveBeenCalled();
    expect(transaction.archiveActivePhases).toHaveBeenCalled();
  });

  it('rejects a missing or invalid tenant before opening a unit of work', async () => {
    await expect(service.run(undefined, projectId)).rejects.toMatchObject({
      extensions: { code: 'TENANT_REQUIRED' },
    });
    await expect(service.run('invalid', projectId)).rejects.toMatchObject({
      extensions: { code: 'TENANT_REQUIRED' },
    });
    expect(unitOfWork.run).not.toHaveBeenCalled();
  });
});
