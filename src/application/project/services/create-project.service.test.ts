import type { Project } from '../../../domain/project/project.model';
import { ProjectPriority, ProjectStatus } from '../../../domain/project/project.enums';
import type { ProjectRepository } from '../../../domain/project/project.repository';
import type { CreateProjectInput } from '../inputTypes/create-project.input';
import { CreateProjectService } from './create-project.service';

describe('CreateProjectService', () => {
  const tenantId = '11111111-1111-4111-8111-111111111111';
  const repositoryId = 'a54a4545-3d88-4de5-8e7c-862bf11854a8';
  const projectRepository = {
    create: jest.fn(async (project: Project) => ({ ...project, id: repositoryId })),
  };
  const service = new CreateProjectService(
    projectRepository as unknown as ProjectRepository,
  );
  const input: CreateProjectInput = { title: 'Web corporativa' };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('passes a generated ID and tenant to the repository and returns its ID', async () => {
    const result = await service.run(tenantId, input);
    const savedProject = projectRepository.create.mock.calls[0][0];

    expect(savedProject.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(savedProject.tenantId).toBe(tenantId);
    expect(savedProject.status).toBe(ProjectStatus.PLANNED);
    expect(savedProject.priority).toBe(ProjectPriority.MEDIUM);
    expect(result).toBe(repositoryId);
  });
});
