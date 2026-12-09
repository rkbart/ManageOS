# ManageOS

ManageOS is a deterministic, template-driven generator for editable business management applications. It currently supports Gym and Salon presets. Generated apps contain their own Next.js, Prisma, and SQLite source; they do not import or call the generator at runtime.

## Requirements

- Node.js 20.19 or newer
- npm 10 or newer

## Develop the generator

```sh
npm install
npm run build
npm test
```

The CLI supports:

```sh
./node_modules/.bin/bizgen list
./node_modules/.bin/bizgen create titan-gym --industry gym --business-name "Titan Gym" --currency PHP --theme forest --mode light
./node_modules/.bin/bizgen create bella-salon --industry salon --business-name "Bella Salon" --color '#8b5cf6' --modules appointments,inventory
./node_modules/.bin/bizgen validate ./titan-gym
./node_modules/.bin/bizgen export ./titan-gym
```

`create` includes all preset modules by default. Passing `--modules` selects modules and adds their required dependencies. The generator refuses to write into a non-empty directory.

## Use a generated app

```sh
cd titan-gym
npm install
cp .env.example .env
# Set a random AUTH_SECRET of at least 32 characters and a unique ADMIN_PASSWORD of at least 12 characters.
npm run db:setup
npm run dev
```

Open http://localhost:3000 and sign in using `ADMIN_EMAIL` and `ADMIN_PASSWORD`. The initial administrator and sample business records are seeded locally. Admins can create Staff or Administrator accounts in Team access.

## Architecture

- `apps/cli` — Commander CLI commands
- `packages/config` — Zod schemas, Gym and Salon presets, module dependency resolution
- `packages/generator` — independent project creation, configuration validation, source export, and ZIP packaging
- `packages/templates/app` — shared Next.js App Router application, design system, authorization, record CRUD, and tests
- `packages/templates/industries` — industry-specific Prisma models, migrations, dashboard queries, and workflows

Each generated Prisma schema and migration contains only the selected industry's models and enabled modules. The Gym and Salon database models remain separate. Both presets use Prisma ORM 7 and its SQLite adapter. No AI service or paid API is used.

## Verification

`npm test` builds the generator and runs configuration, project generation/export, and CLI tests. The generated-app verification runs a real install, migration, seed, CRUD workflow, production build, and local startup for both industries:

```sh
npm run verify:generated
```

This integration command downloads the generated apps' open-source npm dependencies. It uses temporary project directories and removes them when it finishes.
