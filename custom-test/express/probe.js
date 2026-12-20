import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { cpSync, mkdtempSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { verifyRoutes } from "./probe-routes.js";
import { verifyRequestTools } from "./probe-tools.js";
import { verifyServices } from "./probe-services.js";
import { verifyUploads } from "./probe-uploads.js";
import { verifyShutdown } from "./probe-shutdown.js";
import { verifyTransport } from "./probe-transport.js";

export function stagePublic(executable) {
  cpSync(new URL("./public/", import.meta.url), join(dirname(executable), "public"), { recursive: true });
}

export async function verifyExpress(executable) {
  stagePublic(executable);
  const uploads = mkdtempSync(join(dirname(executable), "uploads-"));
  const env = { ...process.env, JAYESS_DEMO_UPLOAD_DIR: uploads };
  execFileSync(executable, ["--close"], { timeout: 8000, windowsHide: true, env });
  const child = spawn(executable, ["--verify"], { stdio: ["ignore", "pipe", "inherit"], windowsHide: true, env });
  const exited = once(child, "close");
  const reader = createInterface({ input: child.stdout });
  try {
    const [port] = await once(reader, "line", { signal: AbortSignal.timeout(8000) });
    const url = `http://127.0.0.1:${port}`;
    const request = (path, options) => fetch(url + path, { ...options, signal: AbortSignal.timeout(5000) });
    const home = await request("/");
    assert.equal(home.status, 200);
    assert.equal(await home.text(), "Hello from Jayess Express");

    const item = await request("/items/42?published=true");
    assert.equal(item.status, 200);
    assert.equal(item.headers.get("x-powered-by"), "Jayess");
    assert.deepEqual(await item.json(), { id: "42" });
    const deleted = await request("/items/42", { method: "DELETE" });
    assert.equal(deleted.status, 204);
    assert.equal(await deleted.text(), "");

    const echo = await request("/echo", { method: "POST", body: '{"answer":42}' });
    assert.equal(echo.status, 201);
    assert.deepEqual(await echo.json(), { answer: 42 });
    const invalid = await request("/echo", { method: "POST", body: "{" });
    assert.equal(invalid.status, 500);
    assert.equal(await invalid.text(), "Internal Server Error");
    const tooLarge = await request("/echo", { method: "POST", body: "a".repeat(32769) });
    assert.equal(tooLarge.status, 413);
    await tooLarge.text();

    const blocked = await request("/blocked");
    assert.equal(blocked.status, 403);
    assert.equal(await blocked.text(), "Blocked by middleware");
    const missing = await request("/missing");
    assert.equal(missing.status, 404);
    assert.equal(await missing.text(), "Not Found");

    await verifyRoutes(request);
    await verifyRequestTools(request);
    await verifyServices(request);
    await verifyUploads(request, uploads);
  } finally {
    reader.close();
    child.kill();
    await exited;
  }
  await verifyShutdown(executable, env, false);
  await verifyShutdown(executable, env, true);
  await verifyTransport(executable, mkdtempSync(join(dirname(executable), "transport-")));
}
