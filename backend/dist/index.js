"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const app_1 = require("./app");
const PORT = Number(process.env.PORT) || 3000;
app_1.app.listen(PORT, () => {
    console.log("API running on port " + PORT);
});
/*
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
*/
/*import express from "express";

const app = express();

app.get("/api/v1/health", (_req, res) => {
  res.json({ status: "ok" });
});

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log("API running on port " + PORT);
});




/* import express from 'express';

const app = express();

app.get('/', (req, res) => {
  res.send('Hello, World!');
});

app.listen(3000, () => {
  console.log('Server is running on port 3000');
}); */ 
