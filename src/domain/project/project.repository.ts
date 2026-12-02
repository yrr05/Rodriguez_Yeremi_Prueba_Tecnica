import { ProjectFilters, ProjectPage } from './project.model';

export const PROJECT_REPOSITORY = Symbol('PROJECT_REPOSITORY');

export interface ProjectRepository {
  findPage(tenantId: string, filters: ProjectFilters): Promise<ProjectPage>;
}