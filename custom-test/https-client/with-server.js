import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";

export async function withTlsServer(run) {
  const child = fork(fileURLToPath(new URL("./server.js", import.meta.url)), { execArgv: [] });
  try {
    const port = await new Promise((resolve, reject) => {
      child.once("message", resolve);
      child.once("error", reject);
      child.once("exit", (status) => reject(new Error(`HTTPS probe server exited with status ${status}`)));
    });
    const ca = fileURLToPath(new URL("./fixtures/ca.pem", import.meta.url));
    return await run([`https://127.0.0.1:${port}/`, ca, `https://localhost:${port}/`]);
  } finally {
    if (child.connected) child.disconnect();
  }
}
