import { Router, cors, rateLimit, requestLog, session } from "jayess:express";
import { asNumber } from "jayess:json";

export function createServices() {
  const services = Router();
  services.use("/cors", cors({ origin: "https://example.test", credentials: true }));
  services.get("/cors", (req, res) => res.json({ allowed: true }));
  services.use("/limited", rateLimit({ requests: 2, windowMillis: 30000 }));
  services.get("/limited", (req, res) => res.send("Within request limit"));
  services.use("/logged", requestLog());
  services.get("/logged", (req, res) => res.send("Logged"));

  services.use("/visit", session({ cookieName: "jayess.demo", maxAgeSeconds: 60 }));
  services.get("/visit", (req, res) => {
    const visit = req.session;
    if (visit === null) { return res.status(500).send("Session unavailable"); }
    const previous = visit.get("visits");
    const count = previous === null ? 1 : (asNumber(previous) ?? 0) + 1;
    visit.set("visits", count);
    res.set("Set-Cookie", "demo=1; Path=/").json({ count });
  });
  services.post("/visit/regenerate", (req, res) => {
    const visit = req.session;
    if (visit !== null) { visit.regenerate(); }
    res.status(204).end();
  });
  services.post("/visit/logout", (req, res) => {
    const visit = req.session;
    if (visit !== null) { visit.destroy(); }
    res.status(204).end();
  });
  return services;
}
