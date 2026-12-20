import assert from "node:assert/strict";
import { once } from "node:events";
import { readdirSync } from "node:fs";
import { createConnection } from "node:net";
import { setTimeout } from "node:timers/promises";

async function receiveDeadline(port, initial, chunk) {
  const socket = createConnection({ host: "127.0.0.1", port });
  let reply = "";
  let fragments = 0;
  let interval;
  socket.setEncoding("utf8");
  socket.on("data", (data) => { reply += data; });
  const signal = AbortSignal.timeout(2200);
  const closed = once(socket, "close", { signal }).catch((error) => {
    if (error.code !== "ECONNRESET" && error.code !== "EPIPE") throw error;
  });
  try {
    await once(socket, "connect", { signal });
    socket.write(initial);
    interval = setInterval(() => { fragments++; socket.write(chunk); }, 65);
    await closed;
    assert.ok(fragments > 1, "received repeated request fragments before the deadline");
    return reply;
  } finally {
    clearInterval(interval);
    socket.destroy();
    await closed.catch(() => {});
  }
}

export async function verifyReceiveDeadlines(port, directory) {
  const header = await receiveDeadline(port, "GET /status HTTP/1.1\r\nHost: localhost\r\nX-Example: ", "a");
  if (header !== "") assert.match(header, /^HTTP\/1\.1 408\b/u);

  const body = await receiveDeadline(port, "POST /upload HTTP/1.1\r\nHost: localhost\r\nContent-Length: 100\r\n\r\n", "a");
  assert.match(body, /^HTTP\/1\.1 408\b/u);

  const multipart = "POST /upload HTTP/1.1\r\nHost: localhost\r\nContent-Length: 1024\r\n"
    + "Content-Type: multipart/form-data; boundary=demo\r\n\r\n"
    + '--demo\r\nContent-Disposition: form-data; name="file"; filename="sample.txt"\r\n\r\nfirst bytes';
  const upload = await receiveDeadline(port, multipart, "a");
  assert.match(upload, /^HTTP\/1\.1 408\b/u);
  for (let attempt = 0; attempt < 20 && readdirSync(directory).length; attempt++) await setTimeout(10);
  assert.deepEqual(readdirSync(directory), []);
}
