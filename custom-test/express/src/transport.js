import express, { multipart } from "jayess:express";
import { print } from "jayess:console";
import { readTextSync } from "jayess:fs";
import { join } from "jayess:path";
import { sleep } from "jayess:timers";
import { addUploadRoute } from "./upload.js";

export function runTransportProbe(directory, secure) {
  const app = express();
  const state = { completed: false };
  app.get("/pending", async (req, res) => {
    print("pending request entered");
    await sleep(1400);
    state.completed = true;
    res.send("finished");
  });
  app.get("/status", (req, res) => res.json({ completed: state.completed }));
  addUploadRoute(app);
  const options = { port: 0, maxConcurrentRequests: 1, headerTimeoutMillis: 300,
    bodyTimeoutMillis: 400, handlerTimeoutMillis: 0, uploads: multipart(directory) };
  if (secure) {
    return app.listen({ ...options, tls: {
      certificate: readTextSync(join(directory, "server.pem")),
      privateKey: readTextSync(join(directory, "server-key.pem")),
    } }, (port) => { print(port); });
  }
  return app.listen(options, (port) => { print(port); });
}
