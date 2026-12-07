import * as fs from "jayess:fs";
import * as background from "jayess:fs/background";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

function main() {
  const data = { score: 42 };
  fs.writeJsonSync("sync.json", data);
  waitSync(fs.writeJson("deferred.json", fs.readJsonSync("sync.json")));
  const writer = background.writeJson("worker.json", data);
  data.score = 0;
  waitSync(writer);
  fs.writeJsonSync("roundtrip.json", waitSync(background.readJson("worker.json")));
  if (fs.readTextSync("roundtrip.json") !== "{\"score\":42}") { return 1; }
  fs.writeJsonSync("deferred-read.json", waitSync(fs.readJson("deferred.json")));
  if (fs.readTextSync("deferred-read.json") !== "{\"score\":42}") { return 2; }
  fs.writeTextSync("malformed.json", "{");
  try { waitSync(background.readJson("malformed.json")); return 3; }
  catch (message) {}
  print(42);
  return 42;
}
