import { readFileSync } from "node:fs";
import { createServer } from "node:https";

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}.pem`, import.meta.url));
const server = createServer({ key: fixture("server-key"), cert: fixture("server") }, (_, response) => {
  response.end("42");
});
server.listen(0, "127.0.0.1", () => process.send(server.address().port));
process.on("disconnect", () => server.close());
