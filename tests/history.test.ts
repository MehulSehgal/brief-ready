import assert from "node:assert/strict";
import test from "node:test";
import { createBrief } from "../src/lib/brief.ts";
import {
  SAVED_BRIEFS_KEY,
  deleteBriefFromHistory,
  listSavedBriefs,
  saveBriefToHistory,
  type SavedBrief,
} from "../src/lib/history.ts";
import { analyzeRequest } from "../src/lib/server/analyzeRequest.ts";

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

test("saves, opens, and deletes a brief from explicit browser history operations", () => {
  const storage = createMemoryStorage();
  const analysis = analyzeRequest("Build a website.");
  const saved: SavedBrief = {
    id: "brief-1",
    savedAt: "2026-01-01T00:00:00.000Z",
    messages: ["Build a website."],
    analysis,
    questions: analysis.questions,
    brief: createBrief(analysis, analysis.questions),
    changes: [],
  };

  assert.deepEqual(saveBriefToHistory(storage, saved), [saved]);
  assert.deepEqual(listSavedBriefs(storage), [saved]);
  assert.deepEqual(deleteBriefFromHistory(storage, saved.id), []);
  assert.equal(storage.getItem(SAVED_BRIEFS_KEY), "[]");
});

test("reports malformed saved history instead of silently discarding it", () => {
  const storage = createMemoryStorage();
  storage.setItem(SAVED_BRIEFS_KEY, "not-json");

  assert.throws(() => listSavedBriefs(storage), /could not be read/);
});
