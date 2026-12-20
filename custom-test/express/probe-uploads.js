import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { setTimeout } from "node:timers/promises";

export async function verifyUploads(request, directory) {
  const contents = "Jayess upload\n".repeat(850);
  const form = new FormData();
  form.set("note", "streamed to disk");
  form.set("file", new Blob([contents], { type: "text/plain" }), "note.txt");
  const outcome = await request("/upload", { method: "POST", body: form });
  assert.equal(outcome.status, 201);
  assert.deepEqual(await outcome.json(), { filename: "note.txt", field: "file", note: "streamed to disk", contents });

  const oversized = new FormData();
  oversized.set("first", new Blob(["small"]), "first.txt");
  oversized.set("second", new Blob(["a".repeat(16385)]), "second.txt");
  const rejected = await request("/upload", { method: "POST", body: oversized });
  assert.equal(rejected.status, 413);
  await rejected.text();
  for (let attempt = 0; attempt < 20 && readdirSync(directory).length > 0; attempt++) {
    await setTimeout(10);
  }
  assert.deepEqual(readdirSync(directory), []);
}
