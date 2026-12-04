// Prueba de aceptación local: npm run build && node test/prueba-tecnica-postgres.cjs
// Usa los módulos reales de Nest, HTTP y PostgreSQL. No lee ni cambia las tablas habituales.
require('reflect-metadata');

const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { existsSync } = require('node:fs');
const { setTimeout: delay } = require('node:timers/promises');
const { ApolloDriver } = require('@nestjs/apollo');
const { ValidationPipe } = require('@nestjs/common');
const { GraphQLModule } = require('@nestjs/graphql');
const { Test } = require('@nestjs/testing');
const { TypeOrmModule } = require('@nestjs/typeorm');
const { Client } = require('pg');
const request = require('supertest');
const { PhaseModule } = require('../dist/infrastructure/phase/phase.module.js');
const { PhaseEntity } = require('../dist/infrastructure/phase/entities/phase.entity.js');
const { ProjectModule } = require('../dist/infrastructure/project/project.module.js');
const { ProjectEntity } = require('../dist/infrastructure/project/entities/project.entity.js');

if (existsSync('.env')) process.loadEnvFile();

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const VALIDATION_CODES = new Set(['VALIDATION_ERROR', 'BAD_USER_INPUT', 'BAD_REQUEST']);
const schema = 'prueba_gql_' + randomBytes(8).toString('hex');
assert.match(schema, /^prueba_gql_[a-f0-9]{16}$/);
const quotes = '"' + schema + '"';
const db = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
};

async function run() {
  assert(
    ['localhost', '127.0.0.1', '::1'].includes(db.host),
    'Usa DB_HOST local: localhost, 127.0.0.1 o ::1.',
  );

  const sql = new Client({
    host: db.host,
    port: db.port,
    user: db.username,
    password: db.password,
    database: db.database,
    connectionTimeoutMillis: 3000,
  });
  let ownsSchema = false;
  let app;
  let currentStep = 'Preparación';

  try {
    await sql.connect();
    await sql.query('CREATE SCHEMA ' + quotes);
    ownsSchema = true;
    const fixture = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          ...db,
          schema,
          entities: [ProjectEntity, PhaseEntity],
          synchronize: true,
          retryAttempts: 1,
        }),
        GraphQLModule.forRoot({
          driver: ApolloDriver,
          autoSchemaFile: true,
          context: ({ req, res }) => ({ req, res }),
        }),
        ProjectModule,
        PhaseModule,
      ],
    }).compile();
    app = fixture.createNestApplication();
    app.useLogger(false);
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    await app.init();

    const send = async (query, variables = {}, tenant = A) => {
      let call = request(app.getHttpServer()).post('/graphql');
      if (tenant !== null) call = call.set('x-tenant-id', tenant);
      const response = await call.send({ query, variables });
      assert.equal(response.status, 200);
      return response.body;
    };
    const ok = async (query, variables, tenant) => {
      const body = await send(query, variables, tenant);
      assert.equal(body.errors, undefined, JSON.stringify(body.errors));
      return body.data;
    };
    const fails = async (query, variables, tenant, code) => {
      const body = await send(query, variables, tenant);
      assert.equal(body.errors?.[0]?.extensions?.code, code, JSON.stringify(body.errors));
    };
    const pass = (number, title) => {
      console.log('OK ' + String(number).padStart(2, '0') + ' · ' + title);
    };
    const countTable = async (table) => {
      assert(['projects', 'phases'].includes(table));
      const { rows } = await sql.query('SELECT count(*)::int AS count FROM ' + quotes + '.' + table);
      return rows[0].count;
    };
    const createProject = 'mutation($input: CreateProjectInput!) { createProject(input: $input) }';
    const createPhase = 'mutation($input: CreatePhaseInput!) { createPhase(input: $input) }';
    const project = 'query($id: ID!) { project(id: $id) { id title status priority updatedAt } }';
    const phases = 'query($id: ID!) { phases(projectId: $id) { count data { id title order } } }';
    const deleteProject = 'mutation($id: ID!) { deleteProject(id: $id) }';
    const getPhase = 'query($id: ID!) { phase(id: $id) { id projectId } }';

    currentStep = '01: tenant obligatorio';
    await fails(createProject, { input: { title: 'Web' } }, null, 'TENANT_REQUIRED');
    assert.equal(await countTable('projects'), 0);
    pass(1, 'Sin cabecera: TENANT_REQUIRED, sin filas nuevas.');

    currentStep = '02: alta de Web corporativa';
    const p1 = (await ok(createProject, { input: { title: 'Web corporativa', priority: 'HIGH' } })).createProject;
    const web = (await ok(project, { id: p1 })).project;
    assert.equal(web.status, 'PLANNED');
    assert.equal(web.priority, 'HIGH');
    pass(2, 'P1 creado con prioridad HIGH y estado PLANNED.');

    currentStep = '03: alta de App interna';
    await delay(10);
    const p2 = (await ok(createProject, { input: { title: 'App interna', status: 'IN_PROGRESS' } })).createProject;
    assert.equal((await ok(project, { id: p2 })).project.status, 'IN_PROGRESS');
    pass(3, 'P2 creado con estado IN_PROGRESS.');

    currentStep = '04: altas de fases';
    const first = (await ok(createPhase, { input: { projectId: p1, title: 'Descubrimiento', order: 1 } })).createPhase;
    const second = (await ok(createPhase, { input: { projectId: p1, title: 'Diseño', order: 0 } })).createPhase;
    assert.notEqual(first, second);
    assert.equal(await countTable('phases'), 2);
    pass(4, 'Creadas las dos fases de P1.');

    currentStep = '05: destino inexistente';
    await fails(
      createPhase,
      { input: { projectId: randomUUID(), title: 'No disponible', order: 0 } },
      A,
      'PROJECT_NOT_AVAILABLE',
    );
    assert.equal(await countTable('phases'), 2);
    pass(5, 'El proyecto inexistente no admite nuevas fases.');

    currentStep = '06: orden de fases';
    const phasePage = (await ok(phases, { id: p1 })).phases;
    assert.equal(phasePage.count, 2);
    assert.deepEqual(phasePage.data.map(({ title }) => title), ['Diseño', 'Descubrimiento']);
    pass(6, 'Diseño sale primero y el total es 2.');

    currentStep = '07: paginación';
    const projectPage = (await ok('{ projects(limit: 1) { count data { id title } } }')).projects;
    assert.deepEqual(projectPage, { count: 2, data: [{ id: p2, title: 'App interna' }] });
    pass(7, 'La página tiene 1 proyecto aunque count es 2.');

    currentStep = '08: búsqueda y filtro';
    const filters = await ok('{ search: projects(search: "web") { count data { title } } high: projects(priority: HIGH) { count } }');
    assert.deepEqual(filters.search, { count: 1, data: [{ title: 'Web corporativa' }] });
    assert.equal(filters.high.count, 1);
    pass(8, 'Búsqueda sin distinguir mayúsculas y filtro HIGH.');

    currentStep = '09: archivado de proyecto en cascada';
    assert.equal((await ok(deleteProject, { id: p1 })).deleteProject, p1);
    await fails(project, { id: p1 }, A, 'PROJECT_NOT_FOUND');
    assert.deepEqual((await ok(phases, { id: p1 })).phases, { count: 0, data: [] });
    assert.equal(await countTable('projects'), 2);
    assert.equal(await countTable('phases'), 2);
    pass(9, 'P1 y sus fases desaparecen de GraphQL, no de PostgreSQL.');

    currentStep = '10: aislamiento usando tenant B';
    assert.equal((await ok('{ projects { count } }', {}, B)).projects.count, 0);
    await fails(project, { id: p2 }, B, 'PROJECT_NOT_FOUND');
    pass(10, 'Tenant B no puede consultar los proyectos de A.');

    currentStep = '11: actualización de P2';
    const old = (await ok(project, { id: p2 })).project;
    await delay(10);
    assert.equal((await ok('mutation($input: UpdateProjectInput!) { updateProject(input: $input) }',
      { input: { id: p2, title: 'App interna v2' } })).updateProject, p2);
    const changed = (await ok(project, { id: p2 })).project;
    assert.equal(changed.title, 'App interna v2');
    assert.equal(changed.status, old.status);
    assert(Date.parse(changed.updatedAt) > Date.parse(old.updatedAt));
    pass(11, 'Cambian title y updatedAt; el estado no cambia.');

    currentStep = '12: archivar solo una fase';
    const single = (await ok(createPhase, { input: { projectId: p2, title: 'Entrega', order: 0 } })).createPhase;
    assert.equal((await ok('mutation($id: ID!) { deletePhase(id: $id) }', { id: single })).deletePhase, single);
    assert.deepEqual((await ok(phases, { id: p2 })).phases, { count: 0, data: [] });
    await fails(getPhase, { id: single }, A, 'PHASE_NOT_FOUND');
    assert.equal((await ok(project, { id: p2 })).project.id, p2);
    pass(12, 'La fase archivada desaparece y P2 queda activo.');

    currentStep = '13: títulos inválidos';
    const previousCount = await countTable('projects');
    const previousVisibleCount = (await ok('{ projects { count } }')).projects.count;
    for (const title of ['', '   ']) {
      const bad = await send(createProject, { input: { title } });
      assert(VALIDATION_CODES.has(bad.errors?.[0]?.extensions?.code), JSON.stringify(bad.errors));
      const details = bad.errors[0].extensions.originalError ?? bad.errors[0];
      assert.match(JSON.stringify(details), /title/i);
    }
    assert.equal(await countTable('projects'), previousCount);
    assert.equal((await ok('{ projects { count } }')).projects.count, previousVisibleCount);
    pass(13, 'Título vacío y espacios rechazados sin escribir.');

    currentStep = 'Extra: rollback real';
    const rollbackPhase = (await ok(createPhase, { input: { projectId: p2, title: 'Comprobar rollback', order: 0 } })).createPhase;
    // NOT VALID conserva las fases archivadas previamente, pero rechaza cambios nuevos.
    await sql.query('ALTER TABLE ' + quotes + '.phases ADD CONSTRAINT demo_block_archive CHECK ("deletedAt" IS NULL) NOT VALID');
    const problem = await send(deleteProject, { id: p2 });
    assert(problem.errors?.length, 'El archivado debía devolver un error.');
    assert.deepEqual((await ok(project, { id: p2 })).project, changed);
    assert.equal((await ok(getPhase, { id: rollbackPhase })).phase.id, rollbackPhase);
    const { rows } = await sql.query(
      'SELECT p."deletedAt" AS project_archived, f."deletedAt" AS phase_archived FROM ' + quotes +
      '.projects p JOIN ' + quotes + '.phases f ON f."projectId" = p.id WHERE p.id = $1 AND f.id = $2',
      [p2, rollbackPhase],
    );
    assert.deepEqual(rows, [{ project_archived: null, phase_archived: null }]);
    console.log('OK extra · Si falla el archivado de fases, PostgreSQL revierte también el del proyecto.');
    console.log('Resultado: 13/13 pasos y rollback real.');
  } catch (error) {
    throw new Error(currentStep + ': ' + error.message, { cause: error });
  } finally {
    try {
      if (app) await app.close();
    } finally {
      try {
        if (ownsSchema) {
          await sql.query('DROP SCHEMA ' + quotes + ' CASCADE');
          console.log('Esquema temporal eliminado.');
        }
      } finally {
        await sql.end();
      }
    }
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
