CREATE TABLE "TradeListing" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "priceCents" INTEGER,
    "imageRef" TEXT,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TradeListing_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TradeListing_published_category_updatedAt_idx" ON "TradeListing"("published", "category", "updatedAt");

CREATE TABLE "Invoice" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "recipientName" TEXT NOT NULL,
    "recipientEmail" TEXT,
    "issuedOn" TEXT NOT NULL,
    "dueOn" TEXT,
    "totalCents" INTEGER NOT NULL,
    "pdf" BYTEA NOT NULL,
    "sendingAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Invoice_number_key" ON "Invoice"("number");
CREATE INDEX "Invoice_createdAt_idx" ON "Invoice"("createdAt");
