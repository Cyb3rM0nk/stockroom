import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../auth";

export const productsRouter = Router();

productsRouter.use(requireAuth);

// GET /api/v1/products?search=para
productsRouter.get("/", async (req, res) => {
  const companyId = req.user!.companyId;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

  const products = await prisma.product.findMany({
    where: {
      companyId, // only my own company's items
      active: true,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { code: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    select: { id: true, code: true, name: true, scheduleH: true },
    orderBy: { name: "asc" },
    take: 20,
  });

  res.json(products);
});