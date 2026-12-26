import { PrismaClient, Role, MovementType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function createCompany(opts: {
  name: string;
  slug: string;
  productCode: string;
  productName: string;
  received: number;
  issued: number;
}) {
  const passwordHash = await bcrypt.hash("Password123!", 10);

  const company = await prisma.company.create({ data: { name: opts.name } });

  const site = await prisma.site.create({
    data: { companyId: company.id, name: "Main Warehouse" },
  });

  const user = await prisma.user.create({
    data: {
      companyId: company.id,
      email: `admin@${opts.slug}.test`,
      passwordHash,
      name: `${opts.name} Admin`,
      role: Role.ADMIN,
    },
  });

  const product = await prisma.product.create({
    data: {
      companyId: company.id,
      code: opts.productCode,
      name: opts.productName,
    },
  });

  const batch = await prisma.batch.create({
    data: {
      companyId: company.id,
      productId: product.id,
      batchNo: "B001",
      expiryDate: new Date("2027-12-31"),
    },
  });

  const base = {
    companyId: company.id,
    productId: product.id,
    batchId: batch.id,
    siteId: site.id,
    userId: user.id,
  };

  await prisma.stockMovement.createMany({
    data: [
      { ...base, quantity: opts.received, type: MovementType.OPENING, reason: "Opening stock" },
      { ...base, quantity: -opts.issued, type: MovementType.ISSUE, reason: "Sample issue" },
    ],
  });

  console.log(`Created ${opts.name}: login admin@${opts.slug}.test, stock on hand ${opts.received - opts.issued}`);
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run the seed in production");
  }

  // Start clean (children first, parents last)
  await prisma.stockMovement.deleteMany();
  await prisma.batch.deleteMany();
  await prisma.product.deleteMany();
  await prisma.site.deleteMany();
  await prisma.user.deleteMany();
  await prisma.company.deleteMany();

  await createCompany({
    name: "Greenkettle Pharmacy",
    slug: "greenkettle",
    productCode: "PARA500",
    productName: "Paracetamol 500mg Tab",
    received: 100,
    issued: 30,
  });

  await createCompany({
    name: "Demo Pharma",
    slug: "demo",
    productCode: "AMOX500",
    productName: "Amoxicillin 500mg Cap",
    received: 200,
    issued: 50,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());