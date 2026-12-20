import express from "jayess:express";
import { print } from "jayess:console";
import { setInterval, sleep } from "jayess:timers";

export function runShutdownProbe() {
  const app = express();
  const state = { active: false, draining: false };
  app.get("/work", async (req, res) => {
    state.active = true;
    const delay = req.get("x-probe-slow") === "yes" ? 5000 : 90;
    await sleep(delay);
    res.send("finished");
  });
  app.get("/stop", (req, res) => {
    if (state.active) { state.draining = true; }
    res.json({ active: state.active });
  });
  return app.listen({ port: 0, maxConcurrentRequests: 2, handlerTimeoutMillis: 0, shutdownTimeoutMillis: 250 }, (port, stop) => {
    print(port);
    const close = stop;
    setInterval(() => { if (state.draining) { close(); } }, 5);
  });
}
