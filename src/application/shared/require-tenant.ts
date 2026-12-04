import { isUUID } from 'class-validator';
import { GraphQLError } from 'graphql';

export function requireTenant(tenantId: string | undefined): string {
  if (!tenantId || !isUUID(tenantId)) {
    throw new GraphQLError(
      'La cabecera x-tenant-id es obligatoria y debe contener un UUID válido.',
      { extensions: { code: 'TENANT_REQUIRED' } },
    );
  }
  return tenantId;
}
