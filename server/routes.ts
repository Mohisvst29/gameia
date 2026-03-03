import type { Express } from "express";
import { createServer, type Server } from "node:http";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || "https://pqibnnctnotkwkbyvyqp.supabase.co";
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";

async function runMigrations() {
  if (!SUPABASE_KEY) return;
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/run_migration`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
      body: JSON.stringify({
        sql: "ALTER TABLE members ADD COLUMN IF NOT EXISTS shares DECIMAL(4,2) NOT NULL DEFAULT 1.0",
      }),
    });
    if (response.ok) {
      console.log("[Migration] shares column added or already exists");
    }
  } catch {
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  runMigrations();

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/migration-sql", (_req, res) => {
    res.json({
      sql: "ALTER TABLE members ADD COLUMN IF NOT EXISTS shares DECIMAL(4,2) NOT NULL DEFAULT 1.0;",
      instructions: "Run this SQL in your Supabase Dashboard -> SQL Editor to enable fractional shares support",
    });
  });

  const httpServer = createServer(app);
  return httpServer;
}
