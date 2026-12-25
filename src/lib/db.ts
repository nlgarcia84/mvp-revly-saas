import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

// En desarrollo, Next.js puede recargar los módulos varias veces. Guardar el
// cliente en globalThis evita crear demasiadas conexiones a la base de datos.
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function createPrismaClient(): PrismaClient {
  const value = process.env.DATABASE_URL;
  if (!value) throw new Error('Falta DATABASE_URL.');

  const url = new URL(value);
  // Supabase session pooler (5432) keeps one backend connection per
  // serverless instance. Use its transaction pooler for Vercel, where
  // instances are short-lived and can otherwise exhaust the 15-connection
  // session limit.
  if (url.hostname.includes('pooler.supabase.com') && url.port === '5432') {
    url.port = '6543';
    url.searchParams.set('pgbouncer', 'true');
  }

  const pool = new pg.Pool({
    connectionString: url.toString(),
    // Vercel puede ejecutar varias instancias en paralelo. El pool por defecto
    // abre hasta 10 conexiones por instancia y agota el límite del pooler de
    // Supabase (15 conexiones en modo sesión).
    max: 1,
    idleTimeoutMillis: 1_000,
    connectionTimeoutMillis: 5_000,
    ssl: { rejectUnauthorized: false },
  });

  // Prisma usa este adaptador para ejecutar sus consultas a través del driver
  // oficial de PostgreSQL (`pg`).
  const client = new PrismaClient({ adapter: new PrismaPg(pool) });
  if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = client;
  return client;
}

function getPrismaClient(): PrismaClient {
  return globalForPrisma.prisma ?? createPrismaClient();
}

// Mantiene el contrato existente (`prisma.business.findMany(...)`) sin leer
// DATABASE_URL hasta que una ruta realmente ejecute una consulta.
const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = getPrismaClient();
    const value = Reflect.get(client, property, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export default prisma;
