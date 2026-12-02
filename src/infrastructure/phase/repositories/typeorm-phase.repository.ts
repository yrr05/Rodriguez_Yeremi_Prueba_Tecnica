import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { Phase, PhaseFilters, PhasePage } from '../../../domain/phase/phase.model';
import { PhaseRepository } from '../../../domain/phase/phase.repository';
import { PhaseEntity } from '../entities/phase.entity';

@Injectable()
export class TypeOrmPhaseRepository implements PhaseRepository {
  constructor(
    @InjectRepository(PhaseEntity)
    private readonly repository: Repository<PhaseEntity>,
  ) {}

  async create(phase: Phase): Promise<Phase> {
    const entity = this.repository.create(phase);
    return this.toModel(await this.repository.save(entity));
  }

  async findPage(tenantId: string, filters: PhaseFilters): Promise<PhasePage> {
    const query = this.repository
      .createQueryBuilder('phase')
      .where('phase.tenantId = :tenantId', { tenantId });

    if (filters.projectId) {
      query.andWhere('phase.projectId = :projectId', { projectId: filters.projectId });
    }

    if (filters.status) {
      query.andWhere('phase.status = :status', { status: filters.status });
    }

    const [entities, count] = await query
      .orderBy('phase.order', 'ASC')
      .addOrderBy('phase.createdAt', 'ASC')
      .skip(filters.skip)
      .take(filters.limit)
      .getManyAndCount();

    return { data: entities.map((entity) => this.toModel(entity)), count };
  }

  async findById(id: string, tenantId: string): Promise<Phase | null> {
    const entity = await this.repository.findOne({ where: { id, tenantId } });
    return entity ? this.toModel(entity) : null;
  }

  async update(phase: Phase): Promise<Phase> {
    const entity = this.repository.create(phase);
    return this.toModel(await this.repository.save(entity));
  }

  async softDelete(id: string, tenantId: string): Promise<void> {
    await this.repository.softDelete({ id, tenantId });
  }

  private toModel(entity: PhaseEntity): Phase {
    return {
      id: entity.id,
      tenantId: entity.tenantId,
      projectId: entity.projectId,
      title: entity.title,
      order: entity.order,
      status: entity.status,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      deletedAt: entity.deletedAt,
    };
  }
}
