import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import { Role, MovementType } from "@prisma/client";
import { app } from "../src/app";
import { prisma } from "../src/db";

// A random label so this run never clashes with other data
const runId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const password = "TestPassword123!";

type Fixture = {
  companyId: string;
  email: string;
  productId: string;
  productName: string;
};

async function createCompanyWithStock(
  label: "A" | "B",
  received: number,
  issued: number
): Promise<Fixture> {
  const company = await prisma.company.create({
    data: { name: `TEST-${label}-${runId}` },
  });
  const site = await prisma.site.create({
    data: { companyId: company.id, name: "Test Warehouse" },
  });
  const email = `${label.toLowerCase()}-${runId}@isolation.test`;
  const user = await prisma.user.create({
    data: {
      companyId: company.id,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      name: `Tester ${label}`,
      role: Role.ADMIN,
    },
  });
  const productName = `Isolation-${label}-${runId}`;
  const product = await prisma.product.create({
    data: { companyId: company.id, code: `ISO-${label}-${runId}`, name: productName },
  });
  const batch = await prisma.batch.create({
    data: {
      companyId: company.id,
      productId: product.id,
      batchNo: "T001",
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
      { ...base, quantity: received, type: MovementType.OPENING, reason: "test" },
      { ...base, quantity: -issued, type: MovementType.ISSUE, reason: "test" },
    ],
  });
  return { companyId: company.id, email, productId: product.id, productName };
}

async function loginAs(email: string): Promise<string> {
  const res = await request(app).post("/api/v1/auth/login").send({ email, password });
  expect(res.status).toBe(200);
  return res.body.token as string;
}

let A: Fixture;
let B: Fixture;

beforeAll(async () => {
  A = await createCompanyWithStock("A", 100, 30); // stock on hand: 70
  B = await createCompanyWithStock("B", 200, 50); // stock on hand: 150
}, 30000);

afterAll(async () => {
  // Delete only what this test created (children first, parents last)
  const ids = [A, B].filter(Boolean).map((f) => f.companyId);
  await prisma.stockMovement.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.batch.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.product.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.site.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.user.deleteMany({ where: { companyId: { in: ids } } });
  await prisma.company.deleteMany({ where: { id: { in: ids } } });
  await prisma.$disconnect();
}, 30000);

describe("Company isolation (BRD A.2, acceptance test 1)", () => {
  it("a user can read their OWN company's stock (sanity check)", async () => {
    const token = await loginAs(A.email);
    const res = await request(app)
      .get(`/api/v1/stock?productId=${A.productId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(70);
  });

  it("a user of company A asking for company B's stock gets 404 Not found", async () => {
    const token = await loginAs(A.email);
    const res = await request(app)
      .get(`/api/v1/stock?productId=${B.productId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).not.toContain(B.productName);
  });

  it("searching as company A never shows company B's item", async () => {
    const tokenA = await loginAs(A.email);
    const tokenB = await loginAs(B.email);

    const asA = await request(app)
      .get(`/api/v1/products?search=${encodeURIComponent(B.productName)}`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(asA.status).toBe(200);
    expect(asA.body).toEqual([]);

    // ...while company B can find its own item with the same search
    const asB = await request(app)
      .get(`/api/v1/products?search=${encodeURIComponent(B.productName)}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(asB.body).toHaveLength(1);
  });

  it("asking without logging in is refused with 401", async () => {
    const res = await request(app).get(`/api/v1/stock?productId=${A.productId}`);
    expect(res.status).toBe(401);
  });
});