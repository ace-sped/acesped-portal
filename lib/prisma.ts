import dns from 'node:dns';
import { PrismaClient } from '@prisma/client';

// Prefer IPv4 for Neon/AWS hostnames — IPv6 connects often hang or fail on Windows.
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Older Node versions may not support this.
}

// Prevent exhausting database connections during Next.js hot-reloads in development.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function buildDatasourceUrl(): string | undefined {
  const url = process.env.DATABASE_URL;
  if (!url) return undefined;

  // Neon + some Node/OpenSSL stacks fail with channel_binding; strip it for reliability.
  let cleaned = url
    .replace(/([?&])channel_binding=require&?/g, '$1')
    .replace(/[?&]$/, '');

  // Neon pooler works best with a small Prisma pool; high limits exhaust free-tier capacity.
  if (!cleaned.includes('connection_limit')) {
    cleaned = `${cleaned}${cleaned.includes('?') ? '&' : '?'}connection_limit=5&pool_timeout=10&connect_timeout=8`;
  }

  return cleaned;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    ...(buildDatasourceUrl() ? { datasourceUrl: buildDatasourceUrl() } : {}),
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

