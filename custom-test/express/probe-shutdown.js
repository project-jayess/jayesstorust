import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { setTimeout } from "node:timers/promises";

export async function verifyShutdown(executable, env, slow) {
  const child = spawn(executable, ["--drain"], { windowsHide: true, stdio: ["ignore", "pipe", "inherit"], env });
  const exited = once(child, "close");
  const reader = createInterface({ input: child.stdout });
  try {
    const [port] = await once(reader, "line", { signal: AbortSignal.timeout(5000) });
    const base = `http://127.0.0.1:${port}`;
    const signal = AbortSignal.timeout(2500);
    const work = fetch(`${base}/work`, { signal, headers: slow ? { "x-probe-slow": "yes" } : {} })
      .then(async (reply) => ({ status: reply.status, text: await reply.text() })).catch(() => null);
    let active = false;
    while (!active) {
      ({ active } = await (await fetch(`${base}/stop`, { signal })).json());
      if (!active) await setTimeout(10);
    }
    const result = await work;
    if (slow) assert.notEqual(result?.text, "finished");
    else assert.deepEqual(result, { status: 200, text: "finished" });
    const [status] = await Promise.race([exited, setTimeout(1500, [], { ref: false })]);
    assert.equal(status, 0);
  } finally {
    reader.close();
    if (child.exitCode === null) child.kill();
    await exited;
  }
}
