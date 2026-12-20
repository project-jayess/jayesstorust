import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { cpSync, mkdirSync, readFileSync } from "node:fs";
import { get } from "node:https";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { setTimeout } from "node:timers/promises";
import { verifyReceiveDeadlines } from "./probe-receive.js";

const fixtures = new URL("../https-client/fixtures/", import.meta.url);

async function withServer(executable, mode, directory, verify) {
  mkdirSync(directory, { recursive: true });
  const env = { ...process.env, JAYESS_DEMO_UPLOAD_DIR: directory };
  const child = spawn(executable, [mode], { stdio: ["ignore", "pipe", "inherit"], windowsHide: true, env });
  const exited = once(child, "close");
  const reader = createInterface({ input: child.stdout });
  try {
    const [port] = await once(reader, "line", { signal: AbortSignal.timeout(5000) });
    await verify(Number(port), reader);
  } finally {
    reader.close();
    child.kill();
    await exited;
  }
}

async function verifyDisconnect(port, reader) {
  const base = `http://127.0.0.1:${port}`;
  const abort = new AbortController();
  const entered = once(reader, "line", { signal: AbortSignal.timeout(5000) });
  const pending = fetch(`${base}/pending`, { headers: { connection: "close" }, signal: abort.signal });
  const cancelled = assert.rejects(pending, { name: "AbortError" });
  assert.deepEqual(await entered, ["pending request entered"]);
  abort.abort();
  await cancelled;
  const status = async (limit) => (await fetch(`${base}/status`, { signal: AbortSignal.timeout(limit) })).json();
  assert.deepEqual(await status(1000), { completed: false });
  await setTimeout(1500);
  assert.deepEqual(await status(1000), { completed: false });
}

function verifyTls(port) {
  return new Promise((resolve, reject) => {
    const ca = readFileSync(new URL("ca.pem", fixtures));
    get({ hostname: "127.0.0.1", port, path: "/status", ca, signal: AbortSignal.timeout(5000) }, async (response) => {
      try {
        const chunks = [];
        for await (const chunk of response) chunks.push(chunk);
        assert.equal(response.statusCode, 200);
        assert.deepEqual(JSON.parse(Buffer.concat(chunks)), { completed: false });
        resolve();
      } catch (error) { reject(error); }
    }).on("error", reject);
  });
}

export async function verifyTransport(executable, directory) {
  await withServer(executable, "--transport", directory, async (port, reader) => {
    await verifyReceiveDeadlines(port, directory);
    await verifyDisconnect(port, reader);
  });
  const tls = join(dirname(directory), "transport-tls");
  cpSync(fixtures, tls, { recursive: true });
  await withServer(executable, "--transport-tls", tls, verifyTls);
}
