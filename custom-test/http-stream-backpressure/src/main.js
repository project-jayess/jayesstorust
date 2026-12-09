import { print } from "jayess:console";
import { checkSlowReader } from "./slow-reader.js";
import { checkStoppedProducers } from "./stopped-producers.js";

function main() {
  checkSlowReader();
  checkStoppedProducers();
  print(42);
  return 42;
}
