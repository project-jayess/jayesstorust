import { stringify } from "jayess:json";
import * as log from "jayess:log";
import { mutable } from "jayess:object";
import { mutable as mutableArray } from "jayess:array";
import { split } from "jayess:string";
import { print } from "jayess:console";

function main() {
  const value = { text: "é\"\\\n", values: [true, null, 42] };
  const expected = "{\"text\":\"é\\\"\\\\\\u000a\",\"values\":[true,null,42]}";
  if (stringify(value) !== expected) { return 1; }
  const object = mutable({ z: "end", a: "start" });
  if (stringify(object) !== "{\"a\":\"start\",\"z\":\"end\"}") { return 2; }
  if (log.formatJson("info", value) !== "{\"level\":\"info\",\"value\":{\"text\":\"é\\\"\\\\\\u000a\",\"values\":[true,null,42]}}") { return 3; }
  try { stringify(1 / 0); return 4; } catch (message) {}
  if (stringify(mutableArray([false, 42])) !== "[false,42]" || stringify(split("a,b", ",")) !== "[\"a\",\"b\"]") { return 5; }
  log.debug("starting");
  log.info("ready");
  log.warn("warning");
  log.error("failure");
  log.withLevel("warn", "explicit");
  log.withLevel("custom", "done");
  print(42);
  return 42;
}
