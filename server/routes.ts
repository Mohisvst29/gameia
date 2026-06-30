import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { getDb } from "./db";
import { randomUUID } from "crypto";

export async function registerRoutes(app: Express): Promise<Server> {

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/migration-sql", (_req, res) => {
    res.json({
      sql: "",
      instructions: "No SQL migrations needed. Database has been migrated to MongoDB.",
    });
  });

  app.post("/api/db", async (req, res) => {
    try {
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
      const mapMongoDocToRow = (doc: any) => {
        if (!doc) return doc;
        const row = { ...doc };
        if (row._id) {
          row.id = row._id.toString();
          delete row._id;
        }
        return row;
      };

      if (action === "select") {
        // Projection
        let projection: any = {};
        if (selectFields && selectFields !== "*") {
          const fields = selectFields.split(",").map((f: string) => f.trim());
          fields.forEach((f: string) => {
            const fieldName = f === "id" ? "_id" : f;
            projection[fieldName] = 1;
          });
        }

        let cursor = collection.find(mongoQuery, { projection });

        // Sorting
        if (orderBy) {
          const sortFieldName = orderBy.field === "id" ? "_id" : orderBy.field;
          cursor = cursor.sort({ [sortFieldName]: orderBy.ascending ? 1 : -1 });
        }

        // Limit
        if (limitVal) {
          cursor = cursor.limit(limitVal);
        }

        const docs = await cursor.toArray();
        const rows = docs.map(mapMongoDocToRow);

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
        const mappedInserted = preparedData.map(mapMongoDocToRow);

        return res.json({ data: mappedInserted, error: null });
      }

      if (action === "update") {
        const preparedData = { ...data };
        if (preparedData.id) {
          preparedData._id = preparedData.id;
          delete preparedData.id;
        }

        await collection.updateMany(mongoQuery, { $set: preparedData });

        // Retrieve updated documents to return to the client
        const updatedDocs = await collection.find(mongoQuery).toArray();
        const mappedUpdated = updatedDocs.map(mapMongoDocToRow);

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

  const httpServer = createServer(app);
  return httpServer;
}

