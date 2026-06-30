import express from "express";
import { getDb, connectToDatabase } from "../server/db";
import { randomUUID } from "crypto";

const app = express();

app.use(
  express.json({
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

app.use(express.urlencoded({ extended: false }));

// CORS setup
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

// Lazy DB connection for serverless
let dbReady: Promise<void> | null = null;

function ensureDb() {
  if (!dbReady) {
    dbReady = connectToDatabase().then(() => {
      console.log("MongoDB ready for serverless function");
    }).catch((err) => {
      dbReady = null; // Allow retry on next request
      throw err;
    });
  }
  return dbReady;
}

// Health check
app.get("/api/health", async (_req, res) => {
  try {
    await ensureDb();
    res.json({ status: "ok" });
  } catch (err: any) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

app.get("/api/migration-sql", (_req, res) => {
  res.json({
    sql: "",
    instructions: "No SQL migrations needed. Database has been migrated to MongoDB.",
  });
});

// Database proxy endpoint
app.post("/api/db", async (req, res) => {
  try {
    await ensureDb();

    const {
      table,
      action,
      selectFields,
      data,
      filters,
      orderBy,
      limit: limitVal,
      single,
      maybeSingle,
    } = req.body;

    const db = getDb();
    const collection = db.collection(table);

    // Build MongoDB query from filters
    const mongoQuery: any = {};
    if (filters && Array.isArray(filters)) {
      for (const f of filters) {
        const fieldName = f.field === "id" ? "_id" : f.field;
        if (f.type === "eq") {
          mongoQuery[fieldName] = f.value;
        } else if (f.type === "neq") {
          mongoQuery[fieldName] = { $ne: f.value };
        } else if (f.type === "in") {
          mongoQuery[fieldName] = { $in: f.value };
        }
      }
    }

    // Map Mongo doc _id back to id for the frontend
    const mapDoc = (doc: any) => {
      if (!doc) return doc;
      const row = { ...doc };
      if (row._id) {
        row.id = row._id.toString();
        delete row._id;
      }
      return row;
    };

    if (action === "select") {
      let projection: any = {};
      if (selectFields && selectFields !== "*") {
        const fields = selectFields.split(",").map((f: string) => f.trim());
        fields.forEach((f: string) => {
          const fieldName = f === "id" ? "_id" : f;
          projection[fieldName] = 1;
        });
      }

      let cursor = collection.find(mongoQuery, { projection });

      if (orderBy) {
        const sortFieldName = orderBy.field === "id" ? "_id" : orderBy.field;
        cursor = cursor.sort({ [sortFieldName]: orderBy.ascending ? 1 : -1 });
      }

      if (limitVal) {
        cursor = cursor.limit(limitVal);
      }

      const docs = await cursor.toArray();
      const rows = docs.map(mapDoc);

      if (single) {
        if (rows.length === 0) {
          return res.json({ data: null, error: { message: "No rows found", code: "PGRST116" } });
        }
        return res.json({ data: rows[0], error: null });
      }

      if (maybeSingle) {
        return res.json({ data: rows[0] || null, error: null });
      }

      return res.json({ data: rows, error: null });
    }

    if (action === "insert") {
      const dataToInsert = Array.isArray(data) ? data : [data];
      if (dataToInsert.length === 0) {
        return res.json({ data: [], error: null });
      }

      const preparedData = dataToInsert.map((item: any) => {
        const prepared = { ...item };
        if (prepared.id) {
          prepared._id = prepared.id;
          delete prepared.id;
        } else {
          prepared._id = randomUUID();
        }
        if (table === "jam3eyas" && !prepared.created_at) {
          prepared.created_at = new Date().toISOString();
        }
        if (table === "members" && !prepared.join_date) {
          prepared.join_date = new Date().toISOString();
        }
        return prepared;
      });

      await collection.insertMany(preparedData);
      const mappedInserted = preparedData.map(mapDoc);

      return res.json({ data: mappedInserted, error: null });
    }

    if (action === "update") {
      const preparedData = { ...data };
      if (preparedData.id) {
        preparedData._id = preparedData.id;
        delete preparedData.id;
      }

      await collection.updateMany(mongoQuery, { $set: preparedData });

      const updatedDocs = await collection.find(mongoQuery).toArray();
      const mappedUpdated = updatedDocs.map(mapDoc);

      return res.json({ data: mappedUpdated, error: null });
    }

    if (action === "delete") {
      const deleteResult = await collection.deleteMany(mongoQuery);
      return res.json({ data: { deletedCount: deleteResult.deletedCount }, error: null });
    }

    return res.status(400).json({ data: null, error: { message: `Unknown action: ${action}` } });
  } catch (err: any) {
    console.error("Database Proxy Error:", err);
    return res.status(500).json({ data: null, error: { message: err.message } });
  }
});

export default app;
