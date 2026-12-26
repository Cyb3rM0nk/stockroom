import "dotenv/config";
import express from "express";
import { authRouter } from "./routes/auth";
import { productsRouter } from "./routes/products";
import { stockRouter } from "./routes/stock";

export const app = express();
app.use(express.json());

app.get("/api/v1/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/products", productsRouter);
app.use("/api/v1/stock", stockRouter);