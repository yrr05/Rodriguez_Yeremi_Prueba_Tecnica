import type { Project, ProjectFilters, ProjectPage } from './project.model';

export const PROJECT_REPOSITORY = Symbol('PROJECT_REPOSITORY');

export interface ProjectRepository {
  create(project: Project): Promise<Project>;
  findPage(tenantId: string, filters: ProjectFilters): Promise<ProjectPage>;
  findById(id: string, tenantId: string): Promise<Project | null>;
}
