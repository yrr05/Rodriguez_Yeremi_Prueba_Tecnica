import type { Project } from './project.model';

export const PROJECT_ARCHIVE_UNIT_OF_WORK = Symbol('PROJECT_ARCHIVE_UNIT_OF_WORK');

export interface ProjectArchiveTransaction {
  findActiveProject(id: string, tenantId: string): Promise<Project | null>;
  archiveProject(id: string, tenantId: string, archivedAt: Date): Promise<boolean>;
  archiveActivePhases(projectId: string, tenantId: string, archivedAt: Date): Promise<void>;
}

export interface ProjectArchiveUnitOfWork {
  run<T>(operation: (transaction: ProjectArchiveTransaction) => Promise<T>): Promise<T>;
}
