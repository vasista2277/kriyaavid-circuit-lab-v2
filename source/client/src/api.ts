// PUBLIC-FOR-NOW local-only save client (boss 2026-12-20 evening):
// the lab is shared by link for outside testing, so no server actions
// are published and nothing a visitor builds leaves their browser.
// This stub keeps the exact call shape App.tsx already handles:
// list = empty, save = the named no-identity path (browser-only save
// message), delete = no-op. Making the lab private again: restore
// `createActionClient<typeof Actions>()` here and rename
// ArchivedActions back to Actions in server/src/actions.ts — schema,
// migrations and saved rows were left untouched for that day.

export interface SavedProjectRow {
  id: number;
  name: string;
  data: string;
  updated_at: string;
}

export const api = {
  async listProjects(_args: Record<string, never>): Promise<{ projects: SavedProjectRow[] }> {
    return { projects: [] };
  },
  async saveProject(_args: { name: string; data: string }): Promise<{ id: number; name: string }> {
    throw new Error(
      "No verified viewer identity, so this save stays in your browser only.",
    );
  },
  async deleteProject(_args: { id: number }): Promise<{ ok: boolean }> {
    return { ok: false };
  },
};
