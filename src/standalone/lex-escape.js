import { join } from "jayess:array";
import { asString, parse } from "jayess:json";
import { includes, indexOf, toLower } from "jayess:string";
import { advance, current, lexError } from "./lex-input.js";

function readHex(state, width) {
  var digits = "";
  var value = 0;
  for (var position = 0; position < width; position++) {
    const char = advance(state);
    const digit = char === "" ? -1 : indexOf("0123456789abcdef", toLower(char));
    if (digit < 0) { lexError(state, "Invalid hexadecimal string escape"); }
    digits = join([digits, char], "");
    value = value * 16 + digit;
  }
  return { digits, value };
}

function readEscapedScalar(state, short) {
  const first = readHex(state, short ? 2 : 4);
  var encoded = join(["\\u", short ? "00" : "", first.digits], "");
  if (first.value >= 55296 && first.value <= 57343) {
    if (first.value >= 56320 || advance(state) !== "\\" || advance(state) !== "u") {
      lexError(state, "String contains an unpaired UTF-16 surrogate");
    }
    const second = readHex(state, 4);
    if (second.value < 56320 || second.value > 57343) {
      lexError(state, "String contains an unpaired UTF-16 surrogate");
    }
    encoded = join([encoded, "\\u", second.digits], "");
  }
  return asString(parse(join(["\"", encoded, "\""], ""))) ?? "";
}

export function readEscaped(state, template) {
  const char = advance(state);
  if (char === "n") { return "\n"; }
  if (char === "r") { return "\r"; }
  if (char === "t") { return "\t"; }
  if (char === "b") { return "\b"; }
  if (char === "f") { return "\f"; }
  if (char === "v") { return "\v"; }
  if (char === "0") {
    const next = current(state);
    if (next === "" || !includes("0123456789", next)) { return "\0"; }
  }
  if (char === "x" || char === "u") { return readEscapedScalar(state, char === "x"); }
  if (char === "\\" || char === "'" || char === "\"") { return char; }
  if (template && (char === "$" || char === "`")) { return char; }
  if (template && (char === "\r" || char === "\n" || char === "\u2028" || char === "\u2029")) {
    if (char === "\r" && current(state) === "\n") { advance(state); }
    return "";
  }
  lexError(state, "Unsupported string escape");
  return "";
}
