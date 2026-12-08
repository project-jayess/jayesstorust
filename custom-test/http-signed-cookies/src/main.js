import { checkSession } from "./session.js";
import { checkRoundTrip } from "./round-trip.js";
import { print } from "jayess:console";

function main() {
  if (!checkSession()) { return 1; }
  if (!checkRoundTrip()) { return 2; }
  print(42);
  return 42;
}
