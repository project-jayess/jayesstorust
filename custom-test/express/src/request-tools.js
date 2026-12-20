import { Router } from "jayess:express";
import { get } from "jayess:object";
import { sleep } from "jayess:timers";

export function createRequestTools() {
  const tools = Router();
  tools.use((req, res) => {
    req.locals.set("correlation", req.get("X-Correlation") ?? "anonymous");
  });
  tools.get("/locals", async (req, res) => {
    await sleep(10);
    res.status(201).set("X-Tools", "active").json({
      correlation: req.locals.get("correlation"), mode: get(req.query, "mode"),
    });
  });
  tools.get("/stream", (req, res) => {
    var chunk = 0;
    const next = async () => {
      await sleep(4);
      chunk = chunk + 1;
      if (chunk === 1) { return "first\n"; }
      if (chunk === 2) { return "second\n"; }
      return null;
    };
    res.streamText(next, { contentType: "text/plain" }, 4);
  });
  tools.get("/error", (req, res) => { throw "tool error"; });
  tools.get("/timeout", async (req, res) => { await sleep(5000); res.send("late reply"); });
  tools.onError((message, req, res) => res.json({ message, correlation: req.locals.get("correlation") }));
  return tools;
}
