import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../auth";

export const stockRouter = Router();

stockRouter.use(requireAuth);

// GET /api/v1/stock?productId=...
stockRouter.get("/", async (req, res) => {
  const companyId = req.user!.companyId;
  const productId = req.query.productId;

  if (typeof productId !== "string" || productId.length === 0) {
    return res.status(400).json({ error: "productId is required" });
  }

  // The product must belong to MY company. Otherwise: "not found".
  const product = await prisma.product.findFirst({
    where: { id: productId, companyId },
    select: { id: true, code: true, name: true, scheduleH: true },
  });
  if (!product) {
    return res.status(404).json({ error: "Not found" });
  }

  // Add up the ledger: sum of movements, per site and batch
  const grouped = await prisma.stockMovement.groupBy({
    by: ["siteId", "batchId"],
    where: { companyId, productId },
    _sum: { quantity: true },
  });

  const sites = await prisma.site.findMany({
    where: { companyId, id: { in: grouped.map((g) => g.siteId) } },
  });
  const batches = await prisma.batch.findMany({
    where: { companyId, id: { in: grouped.map((g) => g.batchId) } },
  });

  const rows = grouped
    .map((g) => {
      const batch = batches.find((b) => b.id === g.batchId);
      return {
        siteId: g.siteId,
        siteName: sites.find((s) => s.id === g.siteId)?.name ?? "",
        batchId: g.batchId,
        batchNo: batch?.batchNo ?? "",
        expiryDate: batch?.expiryDate ?? null,
        quantity: g._sum.quantity ?? 0,
      };
    })
    .filter((r) => r.quantity !== 0)
    .sort((a, b) => String(a.expiryDate).localeCompare(String(b.expiryDate))); // earliest expiry first

  const total = rows.reduce((sum, r) => sum + r.quantity, 0);

  res.json({ product, total, rows });
});