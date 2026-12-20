import { Router, json, urlencoded } from "jayess:express";
import { get } from "jayess:object";
import { createCatalog } from "./catalog.js";
import { addOverlapRoutes } from "./overlap.js";

export function createApi() {
  const api = Router();
  api.use(json());
  api.use(urlencoded());
  const catalog = createCatalog();
  api.use("/catalog", catalog);

  api.use("/staff", (req, res, next) => {
    if (get(req.headers, "x-demo-role") === "staff") { next(); }
    else { res.status(403); res.send("Staff only"); }
  });
  api.get("/staff", (req, res) => res.send("Staff dashboard"));
  api.get("/staffing", (req, res) => res.send("Public staffing page"));

  api.post("/data", (req, res, next) => { res.set("X-Route", "data"); next(); },
    (req, res) => res.json(req.parsedBody));
  api.route("GET", "/fallthrough", (req, res, next) => next());
  api.get("/fallthrough", (req, res) => res.send("Next route"));
  addOverlapRoutes(api);

  api.get("/error", (req, res) => { throw "Example error"; });
  api.onError((message, req, res) => res.json({ message, originalUrl: req.originalUrl }));
  return api;
}
