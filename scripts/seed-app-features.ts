import { PrismaClient } from '@prisma/client';
import { backfillRoleFeatureLinks, ensureDefaultAppFeatures } from '../lib/app-features';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding default app features...');
  await ensureDefaultAppFeatures();
  console.log('Backfilling role feature links...');
  await backfillRoleFeatureLinks();
  console.log('Done.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
