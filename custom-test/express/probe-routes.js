import assert from "node:assert/strict";
import { setTimeout } from "node:timers/promises";

export async function verifyRoutes(request) {
  const catalog = "/api/catalog";
  const item = await request(`${catalog}/items/42?page=2`);
  assert.deepEqual(await item.json(), { id: "42", base: catalog, query: "2" });
  assert.deepEqual(await (await request(`${catalog}/items`)).json(), { id: null, base: catalog, query: null });
  assert.equal(await (await request(`${catalog}/files/images/logo.png`)).text(), "images/logo.png");
  assert.equal((await request("/api/staff")).status, 403);
  assert.equal(await (await request("/api/staff", { headers: { "x-demo-role": "staff" } })).text(), "Staff dashboard");
  assert.equal(await (await request("/api/staffing")).text(), "Public staffing page");
  assert.equal(await (await request("/api/fallthrough")).text(), "Next route");

  const post = (type, body) => request("/api/data", { method: "POST", headers: { "content-type": type }, body });
  const json = await post("application/json", '{"answer":42}');
  assert.equal(json.headers.get("x-route"), "data");
  assert.deepEqual(await json.json(), { answer: 42 });
  assert.deepEqual(await (await post("application/x-www-form-urlencoded", "name=Jayess+Express&note=a%26b")).json(),
    { name: "Jayess Express", note: "a&b" });
  const malformed = await post("application/json", "{");
  assert.equal(malformed.status, 400);
  assert.deepEqual(await malformed.json(), { message: "Invalid request body", originalUrl: "/api/data" });
  const error = await request("/api/error");
  assert.equal(error.status, 500);
  assert.deepEqual(await error.json(), { message: "Example error", originalUrl: "/api/error" });

  const jumped = await request("/jump", { redirect: "manual" });
  assert.equal(jumped.status, 307);
  assert.equal(jumped.headers.get("location"), "/");
  const note = await request("/assets/note.txt");
  assert.match(note.headers.get("content-type"), /^text\/plain/u);
  assert.match(await note.text(), /served by Jayess Express/u);
  assert.match(await (await request("/download")).text(), /served by Jayess Express/u);
  assert.equal(await (await request("/assets/fallback")).text(), "Static middleware passed through");

  const slow = request("/api/slow").then((response) => response.json());
  let waiting = false;
  for (let attempt = 0; attempt < 20 && !waiting; attempt++) {
    ({ waiting } = await (await request("/api/release")).json());
    if (!waiting) await setTimeout(10);
  }
  assert.equal(waiting, true);
  assert.deepEqual(await slow, { released: true });
}
