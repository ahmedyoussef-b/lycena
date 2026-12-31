-- CreateTable
CREATE TABLE "vector_documents" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "chromaId" TEXT NOT NULL,
    "collection" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vector_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vector_documents_chromaId_key" ON "vector_documents"("chromaId");

-- CreateIndex
CREATE INDEX "vector_documents_entityType_entityId_idx" ON "vector_documents"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "vector_documents_collection_idx" ON "vector_documents"("collection");
