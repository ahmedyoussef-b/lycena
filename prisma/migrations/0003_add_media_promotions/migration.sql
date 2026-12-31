-- CreateTable
CREATE TABLE "media_promotions" (
    "id" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "fromWallId" TEXT,
    "toWallId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "validatedById" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "motif" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_promotions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "media_promotions_mediaId_status_idx" ON "media_promotions"("mediaId", "status");
CREATE INDEX "media_promotions_toWallId_idx" ON "media_promotions"("toWallId");

ALTER TABLE "media_promotions" ADD CONSTRAINT "media_promotions_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "media_promotions" ADD CONSTRAINT "media_promotions_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "media_promotions" ADD CONSTRAINT "media_promotions_validatedById_fkey" FOREIGN KEY ("validatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
