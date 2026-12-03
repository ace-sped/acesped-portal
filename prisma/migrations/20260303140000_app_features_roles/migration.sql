-- CreateEnum
CREATE TYPE "AppFeatureType" AS ENUM ('PAGE', 'MENU');

-- CreateEnum
CREATE TYPE "AppFeatureStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "AppRoleKind" AS ENUM ('ADMIN', 'PORTAL');

-- AlterTable
ALTER TABLE "roles"
ADD COLUMN "kind" "AppRoleKind" NOT NULL DEFAULT 'ADMIN',
ADD COLUMN "dashboardRoute" TEXT NOT NULL DEFAULT '/admin';

-- CreateTable
CREATE TABLE "app_features" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "route" TEXT NOT NULL,
    "type" "AppFeatureType" NOT NULL DEFAULT 'PAGE',
    "status" "AppFeatureStatus" NOT NULL DEFAULT 'ACTIVE',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_features_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_feature_modules" (
    "id" TEXT NOT NULL,
    "featureId" TEXT NOT NULL,
    "parentId" TEXT,
    "name" TEXT NOT NULL,
    "route" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_feature_modules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_features" (
    "id" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "featureId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "role_features_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "app_features_slug_key" ON "app_features"("slug");

-- CreateIndex
CREATE INDEX "app_features_status_idx" ON "app_features"("status");

-- CreateIndex
CREATE INDEX "app_features_sortOrder_idx" ON "app_features"("sortOrder");

-- CreateIndex
CREATE INDEX "app_feature_modules_featureId_idx" ON "app_feature_modules"("featureId");

-- CreateIndex
CREATE INDEX "app_feature_modules_parentId_idx" ON "app_feature_modules"("parentId");

-- CreateIndex
CREATE INDEX "app_feature_modules_sortOrder_idx" ON "app_feature_modules"("sortOrder");

-- CreateIndex
CREATE INDEX "role_features_roleId_sortOrder_idx" ON "role_features"("roleId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "role_features_roleId_featureId_key" ON "role_features"("roleId", "featureId");

-- AddForeignKey
ALTER TABLE "app_feature_modules" ADD CONSTRAINT "app_feature_modules_featureId_fkey" FOREIGN KEY ("featureId") REFERENCES "app_features"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_feature_modules" ADD CONSTRAINT "app_feature_modules_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "app_feature_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_features" ADD CONSTRAINT "role_features_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_features" ADD CONSTRAINT "role_features_featureId_fkey" FOREIGN KEY ("featureId") REFERENCES "app_features"("id") ON DELETE CASCADE ON UPDATE CASCADE;
