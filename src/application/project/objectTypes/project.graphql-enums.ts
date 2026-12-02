import { registerEnumType } from '@nestjs/graphql';
import {
  ProjectPriority,
  ProjectStatus,
} from '../../../domain/project/project.enums';

registerEnumType(ProjectStatus, {
  name: 'ProjectStatus',
});

registerEnumType(ProjectPriority, {
  name: 'ProjectPriority',
});