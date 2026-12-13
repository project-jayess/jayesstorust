import { add as sum } from "rust:arithmetic";
import { starting_score } from "rust:constants";
import { print } from "jayess:console";

function main() {
  const result = sum(starting_score(), 13);
  print(result);
  return result;
}
