import { isJsonText, validate } from "jayess:json";
import { print } from "jayess:console";
import { repeat } from "jayess:string";

function main() {
  if (!isJsonText(" { \"é\": [true, null, -0.25e+2, \"\\uD83D\\uDC08\"] } \r\n")) { return 1; }
  if (validate("[]") !== null || !isJsonText("false")) { return 2; }
  if (isJsonText("01") || isJsonText("1e+") || isJsonText("1e999") || isJsonText("null true")) { return 3; }
  if (isJsonText("[0,]") || isJsonText("{\"a\":0,}") || isJsonText("true\x0c")) { return 4; }
  if (isJsonText("\"\\uD800\"") || isJsonText("\"\\uDC00\"") || isJsonText("\"\\q\"")) { return 5; }
  const error = validate("{\r\n \"é\": }");
  if (error === null || error.message !== "expected a JSON value" || error.line !== 2 || error.column !== 7) { return 6; }
  const deep = validate(repeat("[", 129));
  if (deep === null || deep.message !== "JSON nesting limit exceeded") { return 7; }
  print(42);
  return 42;
}
