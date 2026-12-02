import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  ProjectFilters,
  ProjectPage,
} from '../../../domain/project/project.model';
import { ProjectRepository } from '../../../domain/project/project.repository';
import { ProjectEntity } from '../entities/project.entity';

@Injectable()
export class TypeOrmProjectRepository implements ProjectRepository {
  constructor(
    @InjectRepository(ProjectEntity)
    private readonly projects: Repository<ProjectEntity>,
  ) {}

  async findPage(
    tenantId: string,
    filters: ProjectFilters,
  ): Promise<ProjectPage> {
    const query = this.projects
      .createQueryBuilder('project')
      .where('project.tenantId = :tenantId', { tenantId })
      .andWhere('project.deletedAt IS NULL');

    if (filters.status) {
      query.andWhere('project.status = :status', {
        status: filters.status,
      });
    }

    if (filters.priority) {
      query.andWhere('project.priority = :priority', {
        priority: filters.priority,
      });
    }

    if (filters.search) {
      query.andWhere('project.title ILIKE :search', {
        search: `%${filters.search}%`,
      });
    }

    const count = await query.clone().getCount();

    const data = await query
      .orderBy('project.createdAt', 'DESC')
      .take(filters.limit)
      .skip(filters.skip)
      .getMany();

    return { data, count };
  }
}