import express, { bodyJson } from "jayess:express";
import { print } from "jayess:console";
import { parseInt } from "jayess:number";
import { getEnv } from "jayess:process";

function main() {
  const port = parseInt(getEnv("PORT") ?? "3000");
  if (port === null || port < 0 || port > 65535) {
    print("PORT must be an integer from 0 to 65535.");
    return 1;
  }

  const app = express();
  app.get("/", (req, res) => res.send("Hello from Jayess!"));
  app.get("/health", (req, res) => res.json({ ok: true }));
  app.post("/api/echo", (req, res) => res.json(bodyJson(req)));

  return app.listen({ host: "127.0.0.1", port }, (boundPort) => {
    print(`Listening on http://127.0.0.1:${boundPort}`);
  });
}
