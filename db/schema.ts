import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const tickets = sqliteTable("tickets", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  company: text("company").notNull(),
  priority: text("priority").notNull(),
  category: text("category").notNull(),
  confidence: integer("confidence").notNull(),
  description: text("description").notNull(),
  impact: text("impact").notNull(),
  status: text("status").notNull().default("Open"),
  sourceId: text("source_id").notNull(),
  sourceTitle: text("source_title").notNull(),
  sentiment: text("sentiment").notNull(),
  steps: text("steps").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const feedback = sqliteTable("feedback", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ticketId: text("ticket_id").notNull(),
  rating: text("rating").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
