import express, { bodyJson, serveStatic, multipart } from "jayess:express";
import { get } from "jayess:object";
import { print } from "jayess:console";
import { dirname, join } from "jayess:path";
import { argv, cwd, getEnv } from "jayess:process";
import { createDirectoriesSync } from "jayess:fs";
import { sleep } from "jayess:timers";
import { createApi } from "./api.js";
import { createRequestTools } from "./request-tools.js";
import { createServices } from "./services.js";
import { runShutdownProbe } from "./shutdown.js";
import { addUploadRoute } from "./upload.js";
import { runTransportProbe } from "./transport.js";

function executable() {
  for (const argument of argv()) { return argument; }
  return "";
}

function main() {
  const app = express();
  app.use((req, res) => {
    res.set("X-Powered-By", "Jayess");
    if (req.url === "/blocked") {
      res.status(403);
      res.send("Blocked by middleware");
    }
  });
  app.get("/", (req, res) => res.send("Hello from Jayess Express"));
  app.get("/items/:id", async (req, res) => {
    await sleep(5);
    res.json({ id: get(req.params, "id") });
  });
  app.post("/echo", (req, res) => {
    res.status(201);
    res.json(bodyJson(req));
  });
  app.delete("/items/:id", (req, res) => {
    res.status(204);
    res.end();
  });
  const assets = join(dirname(executable()), "public");
  const api = createApi();
  app.use("/api", api);
  app.use("/tools", createRequestTools());
  app.use("/services", createServices());
  app.use("/assets", serveStatic(assets));
  app.get("/assets/fallback", (req, res) => res.send("Static middleware passed through"));
  app.get("/jump", (req, res) => res.redirect(307, "/"));
  app.get("/download", (req, res) => res.sendFile(join(assets, "note.txt")));
  addUploadRoute(app);
  const uploadDirectory = getEnv("JAYESS_DEMO_UPLOAD_DIR") ?? join(cwd(), "temp", "express-uploads");
  createDirectoriesSync(uploadDirectory);
  const uploads = multipart(uploadDirectory, { maxFileBytes: 16384 });

  for (const argument of argv()) {
    if (argument === "--close") { return app.listen(0, (port, stop) => stop()); }
    if (argument === "--drain") { return runShutdownProbe(); }
    if (argument === "--transport" || argument === "--transport-tls") {
      return runTransportProbe(uploadDirectory, argument === "--transport-tls");
    }
    if (argument === "--verify") {
      return app.listen({ port: 0, maxBodyBytes: 32768, maxConcurrentRequests: 2, handlerTimeoutMillis: 750, uploads },
        (bound) => { print(bound); });
    }
  }
  return app.listen({ port: 3000, uploads }, (bound) => { print(bound); });
}
