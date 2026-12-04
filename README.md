# Prueba técnica backend: proyectos y fases

API GraphQL con NestJS, TypeScript, TypeORM y PostgreSQL. Permite gestionar proyectos y sus fases, con búsqueda, filtros, paginación y borrado lógico. Cada operación se ejecuta en el contexto de una organización (tenant). No incluye una interfaz de usuario ni autenticación: GraphiQL es el cliente de pruebas.

## Arranque local

1. Instala [Node.js](https://nodejs.org/en/download/) y npm. Usa Node 22.12 o posterior; la comprobación de entrega se ejecutó con Node 26.13.1. La rama 20 requiere como mínimo 20.19 para las dependencias del proyecto.
2. Instala [PostgreSQL](https://www.postgresql.org/download/) (15 o 16 según el enunciado; comprobado con 16.16; [instalador oficial para Windows](https://www.postgresql.org/download/windows/)). Inicia el servicio, conserva el puerto y las credenciales locales y crea una base vacía, por ejemplo `prueba_tecnica`. En pgAdmin: **Databases → Create → Database**. Si prefieres SQL, conectado a otra base con un rol que pueda crear bases, ejecuta `CREATE DATABASE prueba_tecnica;`. El rol de la app debe poder crear tablas en esa base y, para las pruebas de integración, crear esquemas.
3. Desde la raíz del repositorio:

```powershell
npm ci
Copy-Item .env.example .env
```

En Bash, usa `cp .env.example .env`. Si ya tienes un `.env`, no lo sobrescribas. Edítalo con tu configuración: `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE` y, opcionalmente, `PORT` (por defecto, `3000`). No subas el archivo real a Git.

```sh
npm run start:dev
```

Abre [GraphiQL](http://localhost:3000/graphql). La aplicación crea las tablas que falten con TypeORM en desarrollo; no crea la base de datos. Para la prueba local, no definas `NODE_ENV=production`: desactiva la sincronización y GraphiQL, y este proyecto no incluye migraciones para un despliegue.

En Windows, si aparece `EBUSY` al limpiar `dist`, detén con Ctrl+C otra instancia del mismo proyecto y sal de `dist` en otras terminales. Vuelve a intentar el arranque. Si tienes una compilación reciente y el bloqueo persiste, `npm run start:prod` ejecuta `dist/main.js` sin borrar ni recompilar `dist`. El nombre del script no cambia `NODE_ENV`. Si necesitas recompilar y persiste el bloqueo al borrar la carpeta, ejecuta `node ./node_modules/typescript/bin/tsc -p tsconfig.build.json --incremental false` antes de `npm run start:prod`. Esta alternativa sobrescribe la salida actual sin borrar archivos obsoletos: usa una compilación limpia si has eliminado o renombrado módulos.

## Operaciones GraphQL

Pon esta cabecera en **Headers** de GraphiQL:

```json
{"x-tenant-id":"11111111-1111-4111-8111-111111111111"}
```

Ejecuta cada bloque por separado. Copia el ID devuelto al crear el proyecto a **Variables** como `{"p":"UUID_DEL_PROYECTO"}`; tras crear la fase, usa su ID como `{"f":"UUID_DE_LA_FASE"}` en las operaciones de fase.

```graphql
mutation CrearProyecto {
  createProject(input: {title: "Web corporativa", priority: HIGH})
}
```

```graphql
mutation CrearFase($p: ID!) {
  createPhase(input: {projectId: $p, title: "Diseño", order: 0})
}
```

```graphql
query ConsultarProyecto($p: ID!) {
  project(id: $p) { id title status phases { id title order } }
  projects(search: "web", priority: HIGH, skip: 0, limit: 5) {
    count
    data { id title }
  }
  phases(projectId: $p, limit: 5) { count data { id title status } }
}
```

```graphql
query ConsultarFase($f: ID!) {
  phase(id: $f) { id title status updatedAt }
}
```

```graphql
mutation EditarProyecto($p: ID!) {
  updateProject(input: {id: $p, description: "Rediseño de la web"})
}
```

```graphql
mutation EditarFase($f: ID!) {
  updatePhase(input: {id: $f, status: IN_PROGRESS})
}
```

```graphql
mutation ArchivarFase($f: ID!) { deletePhase(id: $f) }
```

```graphql
mutation ArchivarProyecto($p: ID!) { deleteProject(id: $p) }
```

Para comprobar la cascada, crea otra fase antes de archivar el proyecto. Después, `phases(projectId: $p)` devuelve `count: 0` y `project(id: $p)` devuelve `PROJECT_NOT_FOUND`. Con otro UUID en la cabecera, el proyecto del primer tenant tampoco es accesible. Sin cabecera válida, las operaciones devuelven `TENANT_REQUIRED`.

## Estructura y decisiones

- `src/domain`: modelos, enums y contratos de persistencia, sin depender de Nest ni de TypeORM.
- `src/application`: casos de uso con `run()` y tipos de entrada y salida GraphQL. Los resolvers delegan en estos casos de uso; los DTO validan entradas.
- `src/infrastructure`: resolvers, entidades y repositorios TypeORM. `src/app.module.ts` conecta los módulos con PostgreSQL; [`src/schema.gql`](src/schema.gql) recoge el contrato generado desde TypeScript.
- **Aislamiento y consultas:** los repositorios filtran por tenant y excluyen registros archivados. `count` se calcula con los mismos filtros que la página, pero sin su límite ni desplazamiento. El detalle de un proyecto incluye solo fases activas, ordenadas por `order`.
- **Cambios y archivo:** en una actualización, los campos omitidos conservan su valor. `description: null` borra la descripción. `deletedAt` marca el borrado lógico. El archivo del proyecto y de sus fases activas usa una sola transacción: si una escritura falla, se revierten ambas.
- La cabecera `x-tenant-id` es un contexto para esta prueba, no una credencial. En producción, el tenant debe venir de una identidad autenticada y autorizada.

## Pruebas

```sh
npm run build
npm test -- --runInBand
npm run test:e2e -- --runInBand
node test/prueba-tecnica-postgres.cjs
```

Las pruebas unitarias validan reglas aisladas; las e2e verifican el contrato GraphQL por HTTP con repositorios de prueba. La última ejecuta los 13 pasos de aceptación y un control extra de rollback con PostgreSQL real. Requiere la compilación, una base local existente y los valores del `.env`; crea y elimina su propio esquema, sin usar las tablas habituales. No necesita que la aplicación esté levantada.
