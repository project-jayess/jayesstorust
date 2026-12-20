import { starting_score } from "rust:score";
import { offset } from "./offset.js";
import { print } from "jayess:console";

function main() {
  const answer = starting_score() + offset();
  print(answer);
  return answer;
}
