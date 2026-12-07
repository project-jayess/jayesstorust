import { borrowed, boxed, format_status, io, nested, parse_score } from "rust:errors-probe";
import * as bytes from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const maybe = io(1);
  if (maybe === null || io(0) !== null) { return 1; }
  const [first, second] = nested(false);
  const sum = first + second + maybe;
  if (sum !== 42 || boxed(false) !== 42) { return 2; }
  try { io(-1); return 3; } catch (message) {
    if (message !== "io failed") { return 4; }
  }
  try { nested(true); return 5; } catch (message) {
    if (message !== "boxed text") { return 6; }
  }
  try { boxed(true); return 7; } catch (message) {
    if (message !== "boxed error") { return 8; }
  }
  const [label, buffer] = borrowed(false);
  if (label !== "ready" || bytes.get(buffer, 0) !== 42) { return 9; }
  bytes.set(buffer, 0, 0);
  const [, fresh] = borrowed(false);
  if (bytes.get(fresh, 0) !== 42) { return 10; }
  try { borrowed(true); return 11; } catch (message) {
    if (message !== "borrowed error") { return 12; }
  }
  if (parse_score("42") !== 42 || format_status(false) !== null) { return 13; }
  try { parse_score("invalid"); return 14; } catch (message) {
    if (message === "") { return 15; }
  }
  try { format_status(true); return 16; } catch (message) {
    if (message === "") { return 17; }
  }
  print(sum);
  return sum;
}
