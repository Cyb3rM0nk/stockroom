"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const app = (0, express_1.default)();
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
