-- CreateTable
CREATE TABLE "AftersignCustomer" (
    "id" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "organisationId" TEXT NOT NULL,

    CONSTRAINT "AftersignCustomer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AftersignSetup" (
    "id" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "customerId" INTEGER NOT NULL,
    "teamId" INTEGER,
    "active" BOOLEAN NOT NULL,
    "seats" INTEGER NOT NULL,
    "adminEmail" TEXT NOT NULL,

    CONSTRAINT "AftersignSetup_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AftersignCustomer_organisationId_key" ON "AftersignCustomer"("organisationId");

-- CreateIndex
CREATE UNIQUE INDEX "AftersignSetup_teamId_key" ON "AftersignSetup"("teamId");

-- CreateIndex
CREATE INDEX "AftersignSetup_customerId_idx" ON "AftersignSetup"("customerId");

-- AddForeignKey
ALTER TABLE "AftersignCustomer" ADD CONSTRAINT "AftersignCustomer_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AftersignSetup" ADD CONSTRAINT "AftersignSetup_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "AftersignCustomer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AftersignSetup" ADD CONSTRAINT "AftersignSetup_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;

