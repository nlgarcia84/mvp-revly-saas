import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const steps = {
  generate: [npm, 'exec', '--offline', '--', 'prisma', 'generate'],
  schema: [npm, 'run', 'db:validate'],
  types: [npm, 'run', 'typecheck'],
  tests: [npm, 'run', 'test:ci'],
  pipeline: [npm, 'run', 'test:pipeline'],
  build: [npm, 'run', 'vercel-build'],
};
const profiles = {
  frontend: ['generate', 'types', 'tests', 'build'],
  backend: ['generate', 'types', 'tests', 'build'],
  database: ['generate', 'schema', 'types', 'tests'],
  qa: ['generate', 'schema', 'types', 'tests', 'pipeline', 'build'],
  release: ['generate', 'schema', 'types', 'tests', 'pipeline', 'build'],
};

function main(args) {
  const usage = 'Uso: npm run harness -- <frontend|backend|database|qa|release> [...] [--plan]';
  if (args.includes('--help') || args.length === 0) {
    console.log(usage);
    return 0;
  }

  const planOnly = args.includes('--plan');
  const selected = args.filter(arg => arg !== '--plan');
  if (selected.length === 0 || selected.some(profile => !Object.hasOwn(profiles, profile))) {
    console.error(usage);
    return 2;
  }
  const plan = Object.entries(steps).filter(([name]) =>
    selected.some(profile => profiles[profile].includes(name)),
  );
  console.log(`Perfiles: ${selected.join(', ')}`);
  for (const [, command] of plan) console.log(`  ${command.join(' ')}`);
  if (planOnly) return 0;

  const nodeVersion = readFileSync(new URL('../../.nvmrc', import.meta.url), 'utf8').trim();
  if (process.versions.node.split('.')[0] !== nodeVersion) {
    console.error(`Usa Node ${nodeVersion}, la versión fijada en .nvmrc.`);
    return 2;
  }

  const envFiles = [
    '.env', '.env.local', '.env.production', '.env.production.local',
    '.env.test', '.env.test.local', 'prisma/.env',
  ];
  const present = envFiles.filter(name => existsSync(new URL(`../../${name}`, import.meta.url)));
  if (present.length > 0) {
    console.error(`Usa un checkout de pruebas sin estos archivos de entorno: ${present.join(', ')}.`);
    return 2;
  }

  const env = {
    ...Object.fromEntries(
      Object.entries(process.env)
        .filter(([name]) => ['PATH', 'HOME', 'USERPROFILE', 'TMPDIR', 'TMP', 'TEMP', 'SYSTEMROOT'].includes(name.toUpperCase())),
    ),
    CI: 'true',
    DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/revly_ci',
    NEXT_PUBLIC_SUPABASE_URL: 'https://ci.example.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'ci-placeholder',
    NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
    NEXT_TELEMETRY_DISABLED: '1',
  };
  for (const [name, [command, ...argv]] of plan) {
    console.log(`\n▶ ${name}`);
    const result = spawnSync(command, argv, { cwd: root, env, stdio: 'inherit' });
    if (result.status !== 0) {
      console.error(`✗ ${name}: ${result.error?.message ?? result.signal ?? result.status}`);
      return result.status ?? 1;
    }
    console.log(`✓ ${name}`);
  }
  console.log('\nComprobaciones locales completadas.');
  return 0;
}

process.exitCode = main(process.argv.slice(2));
