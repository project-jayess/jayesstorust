import { order, record, base } from "./config.js";
import { sleep } from "jayess:async";

if (order !== "AB") { throw "left initialized before config"; }
await sleep(1);
record("C");
export const first = base;
