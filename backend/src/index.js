import "dotenv/config";
import express from "express";
import { authRouter } from "./routes/auth";

const app = express();
app.use(express.json());

app.get("/api/v1/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/v1/auth", authRouter);

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log("API running on port " + PORT);
});

