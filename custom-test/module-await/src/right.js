import { order, record } from "./config.js";

if (order !== "ABC") { throw "right initialized before left"; }
record("D");
export const second = 23;
