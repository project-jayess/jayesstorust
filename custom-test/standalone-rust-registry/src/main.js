import { validate_scale_factor as validScale } from "rust:dpi";
import { print } from "jayess:console";

function main() {
  if (!validScale(1.5) || validScale(0)) { return 1; }
  print(42);
  return 42;
}
