# Dipspark

Parking spot booking app built with [SvelteKit](https://kit.svelte.dev/), [Prisma](https://www.prisma.io/) (PostgreSQL) and [Auth.js](https://authjs.dev/) (Slack sign-in). Deployed to Vercel via `@sveltejs/adapter-vercel`.

## Getting started

```bash
npm install        # also runs `prisma generate` (postinstall)
npm run dev        # https://localhost:5173 (self-signed cert, exposed on the network)
```

### Environment variables

Create an env file in the project root (it is git-ignored). Prisma reads:

| Variable       | Used for                                                                                       |
| -------------- | ---------------------------------------------------------------------------------------------- |
| `DATABASE_URL` | Runtime connection used by the app (typically the pooled connection string).                   |
| `DIRECT_URL`   | Direct (non-pooled) connection used by the Prisma CLI for migrations and introspection.         |

Auth.js additionally expects its standard variables (`AUTH_SECRET`, `AUTH_SLACK_ID`, `AUTH_SLACK_SECRET`).

## Database & Prisma

- Schema: [`prisma/schema.prisma`](prisma/schema.prisma)
- Migrations: [`prisma/migrations/`](prisma/migrations) — committed to git, never edit applied migrations
- Client: [`src/lib/server/database.ts`](src/lib/server/database.ts)

All commands below run against the database in your env file. **Check which database it points to before running anything** — if it's production, you are changing production.

### Making a schema change

1. Edit `prisma/schema.prisma`.
2. Generate a migration **without applying it**, and review the SQL:

   ```bash
   npx prisma migrate dev --create-only --name describe_your_change
   ```

   This creates `prisma/migrations/<timestamp>_describe_your_change/migration.sql`. Edit it if needed (e.g. data backfills).

3. Apply pending migrations to the database:

   ```bash
   npx prisma migrate deploy
   ```

4. Regenerate the client (so TypeScript types match the new schema):

   ```bash
   npx prisma generate
   ```

5. Commit the schema change and the new migration folder together.

> ⚠️ `npx prisma migrate dev` (without `--create-only`) applies the migration immediately, and if it detects drift between the migration history and the database it will offer to **reset the database, deleting all data**. Never accept a reset against a shared/production database.
>
> `migrate dev` also needs a temporary shadow database. If your provider doesn't allow Prisma to create one, add `shadowDatabaseUrl = env("SHADOW_DATABASE_URL")` to the `datasource` block and point it at an empty, disposable database.

### Useful commands

```bash
npx prisma migrate status    # which migrations are applied / pending on the database
npx prisma studio            # browse and edit data in the browser
npx prisma format            # format schema.prisma
npx prisma validate          # validate schema.prisma
npx prisma db pull           # introspect the database into schema.prisma (overwrites it)
```

Avoid `npx prisma db push` on a shared database: it syncs the schema without creating a migration, so the migration history gets out of sync.

### Deployment

Migrations are **not** applied automatically on deploy. Run `npx prisma migrate deploy` against the production database before (or right after) deploying code that depends on the new schema. Vercel runs `npm install`, which triggers `prisma generate` via `postinstall`.

## Scripts

| Command           | Description                                  |
| ----------------- | -------------------------------------------- |
| `npm run dev`     | Start the dev server over HTTPS on port 5173 |
| `npm run build`   | Production build                             |
| `npm run preview` | Preview the production build                 |
| `npm run check`   | Type-check with `svelte-check`               |
| `npm run lint`    | Prettier check + ESLint                      |
| `npm run format`  | Format with Prettier                         |
