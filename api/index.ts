import express from "express";
import { registerRoutes } from "../server/routes";
import { connectToDatabase } from "../server/db";

const app = express();

app.use(
  express.json({
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

app.use(express.urlencoded({ extended: false }));

// CORS setup for Vercel Serverless environment
app.use((req, res, next) => {
  const origin = req.header("origin");
  if (origin) {
    res.header("Access-Control-Allow-Origin", origin);
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type");
    res.header("Access-Control-Allow-Credentials", "true");
  }
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

// Lazy initialization wrapper for Vercel
let initializedPromise: Promise<void> | null = null;

async function initialize() {
  await connectToDatabase();
  await registerRoutes(app);
}

app.use(async (req, res, next) => {
  if (!initializedPromise) {
    initializedPromise = initialize();
  }
  await initializedPromise;
  next();
});

export default app;
