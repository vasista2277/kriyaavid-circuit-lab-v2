import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const projectShape = z.object({
  id: z.number(),
  name: z.string(),
  data: z.string(),
  updated_at: z.string(),
});

/**
 * Saved projects are private to the person who saved them. Every read,
 * update and delete is scoped to the verified viewer identity the
 * runtime supplies in ctx.viewer — never to anything the page sends.
 * Returns null when there is no verified person identity (e.g. an
 * anonymous share-link guest): those viewers keep browser-local saves
 * only and never touch the shared table.
 */
function ownerKey(ctx: Ctx): string | null {
  const viewer = ctx.viewer;
  if (!viewer) return null;
  if (viewer.source === "local" && viewer.onBehalfOf) {
    return `peer:${viewer.onBehalfOf.museId}`;
  }
  if (viewer.isOwner) return "space-owner";
  if (viewer.source === "peer") return `peer:${viewer.museId}`;
  if (viewer.source === "local") return `local:${viewer.userId}`;
  return null;
}

/**
 * PUBLIC-FOR-NOW (boss 2026-12-20 evening): this lab is shared by link
 * for outside testing (Arena), so NO server actions are published —
 * the simulator is fully client-side and saves stay in each visitor's
 * own browser. The viewer-scoped save actions below are archived, not
 * deleted: schema/migrations/rows are untouched, and making the lab
 * private again is renaming ArchivedActions back to Actions (and
 * restoring the typed client in client/src/api.ts).
 */
export const Actions = {} satisfies ActionsModule;

export const ArchivedActions = {
  listProjects: defineAction({
    description: "Lists the current viewer's own saved circuit projects, most recently updated first.",
    request: z.object({}),
    response: z.object({ projects: z.array(projectShape) }),
    async handler(ctx) {
      const owner = ownerKey(ctx);
      if (!owner) return { projects: [] };
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.projects)
        .where(eq(schema.projects.ownerKey, owner))
        .orderBy(desc(schema.projects.updatedAt))
        .limit(100);
      return {
        projects: rows.map((r) => ({
          id: r.id,
          name: r.name,
          data: r.data,
          updated_at: r.updatedAt.toISOString(),
        })),
      };
    },
  }),

  saveProject: defineAction({
    description: "Saves a circuit project (components, wires and firmware as JSON) under the current viewer, creating or updating their own project by name.",
    request: z.object({
      name: z.string().trim().min(1).max(120),
      data: z.string().min(2).max(400000),
    }),
    response: z.object({ id: z.number(), name: z.string() }),
    async handler(ctx, args) {
      const owner = ownerKey(ctx);
      if (!owner) {
        throw new Error(
          "No verified viewer identity, so this save stays in your browser only.",
        );
      }
      // Validate the project shape before storing (same bounds the
      // client's import validator enforces), so a corrupt or hostile
      // payload can never become a stored row the bench must swallow.
      const parsed: unknown = JSON.parse(args.data);
      const p = parsed as Record<string, unknown> | null;
      if (
        !p || typeof p !== "object" || Array.isArray(p) ||
        typeof p.name !== "string" || typeof p.code !== "string" ||
        p.code.length > 60000 ||
        !Array.isArray(p.components) || p.components.length > 200 ||
        !Array.isArray(p.wires) || p.wires.length > 500
      ) {
        throw new Error("That save is not a valid circuit project, so it was not stored.");
      }
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.projects)
        .where(
          and(
            eq(schema.projects.ownerKey, owner),
            eq(schema.projects.name, args.name),
          ),
        )
        .limit(1);
      const found = existing[0];
      if (found) {
        await db
          .update(schema.projects)
          .set({ data: args.data, updatedAt: new Date() })
          .where(
            and(
              eq(schema.projects.id, found.id),
              eq(schema.projects.ownerKey, owner),
            ),
          );
        ctx.invalidateQueries();
        return { id: found.id, name: args.name };
      }
      const [inserted] = await db
        .insert(schema.projects)
        .values({ name: args.name, data: args.data, ownerKey: owner })
        .returning();
      if (!inserted) throw new Error("saveProject: insert returned no rows");
      ctx.invalidateQueries();
      return { id: inserted.id, name: args.name };
    },
  }),

  deleteProject: defineAction({
    description: "Deletes one of the current viewer's own saved circuit projects by id.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const owner = ownerKey(ctx);
      if (!owner) return { ok: false };
      const db = ctx.db<typeof schema>();
      const deleted = await db
        .delete(schema.projects)
        .where(
          and(
            eq(schema.projects.id, args.id),
            eq(schema.projects.ownerKey, owner),
          ),
        )
        .returning();
      ctx.invalidateQueries();
      return { ok: deleted.length > 0 };
    },
  }),
} satisfies ActionsModule;
