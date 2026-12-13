-- CreateTable
CREATE TABLE IF NOT EXISTS "laboratories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "icon" TEXT,
    "color" TEXT,
    "image" TEXT,
    "equipment" JSONB,
    "researchAreas" JSONB,
    "capacity" TEXT,
    "location" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "laboratories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "laboratories_slug_key" ON "laboratories"("slug");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "laboratories_slug_idx" ON "laboratories"("slug");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "laboratories_isActive_idx" ON "laboratories"("isActive");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "laboratories_displayOrder_idx" ON "laboratories"("displayOrder");
