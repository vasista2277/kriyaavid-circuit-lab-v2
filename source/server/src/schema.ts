import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const projects = sqliteTable("projects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  // Viewer-scoped owner: saves are private to the person who made them.
  // Legacy rows keep '' and match no viewer, so they are never listed.
  ownerKey: text("owner_key").notNull().default(""),
  data: text("data").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
