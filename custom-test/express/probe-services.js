import assert from "node:assert/strict";

export async function verifyServices(request) {
  const origin = "https://example.test";
  const cors = await request("/services/cors", { method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "GET" } });
  assert.equal(cors.status, 204);
  assert.equal(cors.headers.get("access-control-allow-origin"), origin);
  assert.equal(cors.headers.get("access-control-allow-credentials"), "true");
  assert.equal(cors.headers.get("vary"), "Origin");
  const foreign = await request("/services/cors", { headers: { Origin: "https://another.test" } });
  assert.equal(foreign.headers.get("access-control-allow-origin"), null);
  await foreign.text();

  for (const status of [200, 200, 429]) {
    const limited = await request("/services/limited");
    assert.equal(limited.status, status);
    if (status === 429) assert.ok(Number(limited.headers.get("retry-after")) > 0);
    await limited.text();
  }
  assert.equal(await (await request("/services/logged")).text(), "Logged");

  const visit = (suffix = "", value, method = "GET") => request(`/services/visit${suffix}`, {
    method, headers: value === undefined ? {} : { Cookie: value.split(";")[0] },
  });
  const sessionCookie = (response) => response.headers.getSetCookie().find((cookie) => cookie.startsWith("jayess.demo="));
  const first = await visit();
  const initial = sessionCookie(first);
  assert.match(initial, /HttpOnly; SameSite=Lax/u);
  assert.deepEqual(await first.json(), { count: 1 });
  assert.ok(first.headers.getSetCookie().includes("demo=1; Path=/"));
  assert.deepEqual(await (await visit("", initial)).json(), { count: 2 });

  const rotation = await visit("/regenerate", initial, "POST");
  assert.equal(rotation.status, 204);
  const replacement = sessionCookie(rotation);
  assert.notEqual(replacement, initial);
  assert.deepEqual(await (await visit("", replacement)).json(), { count: 3 });
  assert.deepEqual(await (await visit("", initial)).json(), { count: 1 });
  assert.match(sessionCookie(await visit("/logout", replacement, "POST")), /Max-Age=0/u);
  assert.deepEqual(await (await visit("", replacement)).json(), { count: 1 });
}
