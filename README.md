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

## CLI reference

Run the CLI from the ManageOS repository with `./node_modules/.bin/bizgen`. The
same commands are available as `bizgen` after installing the CLI package.

```sh
# Show all commands and global flags
./node_modules/.bin/bizgen --help

# Show detailed options for one command
./node_modules/.bin/bizgen create --help
./node_modules/.bin/bizgen export --help

# Show the installed CLI version
./node_modules/.bin/bizgen --version

# List supported industry presets
./node_modules/.bin/bizgen list

# Generate Gym and Salon applications
./node_modules/.bin/bizgen create titan-gym --industry gym --business-name "Titan Gym" --currency PHP --theme forest --mode light
./node_modules/.bin/bizgen create bella-salon --industry salon --business-name "Bella Salon" --color '#8b5cf6' --modules appointments,inventory

# Choose a different output folder
./node_modules/.bin/bizgen create titan-gym --industry gym --output ./clients/titan-gym

# Validate a generated project
./node_modules/.bin/bizgen validate ./titan-gym

# Export a project to the default ZIP path or a chosen file
./node_modules/.bin/bizgen export ./titan-gym
./node_modules/.bin/bizgen export ./titan-gym --output ./exports/titan-gym.zip
```

### Commands and options

| Command | Purpose |
| --- | --- |
| `list` | List available industry presets. |
| `create <project-name>` | Generate an independent application. Requires `--industry`. |
| `validate <project-directory>` | Validate the generated configuration and required files. |
| `export <project-directory>` | Create a ZIP archive (excludes local environment secrets, database files, dependencies, and build output). |

`create` options:

| Option | Description |
| --- | --- |
| `-i, --industry <industry>` | Required. `gym` or `salon`. |
| `-b, --business-name <name>` | Display name for the business; defaults to the project name. |
| `-o, --output <directory>` | Destination directory; defaults to the project name. |
| `--color <hex>` | Primary theme color, for example `#8b5cf6`. |
| `--currency <code>` | Currency code, for example `PHP` or `USD`. |
| `--theme <preset>` | Theme preset: `studio`, `midnight`, `forest`, or `orchid`. |
| `--mode <mode>` | Initial color mode: `light` or `dark`. |
| `--modules <list>` | Comma-separated module IDs to include. Required modules and dependencies are added automatically. |
| `-h, --help` | Show help for the command. |

`export` also accepts `-o, --output <file>` to set the ZIP file path. Without
it, the archive is written next to the project directory. `--help` is available
on all commands, and `--version` prints the CLI version.

Module IDs accepted by `--modules`:

- Gym: `dashboard`, `members`, `plans`, `memberships`, `attendance`, `trainers`, `classes`, `payments`, `reports`.
- Salon: `dashboard`, `clients`, `services`, `appointments`, `staff`, `payments`, `inventory`, `reports`.

When `--modules` is omitted, all modules for the selected industry are included.
The generator refuses to write into a non-empty destination directory.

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
