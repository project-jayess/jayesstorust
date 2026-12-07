import { runSync } from "jayess:subprocess";
import { argv } from "jayess:process";
import { readStdin, write, print } from "jayess:console";
import * as bytes from "jayess:bytes";

function payload() {
  var value = bytes.fromArray([65, 0, 66, 10]);
  for (var n = 0; n < 16; n = n + 1) { value = bytes.concat(value, value); }
  return value;
}

function executable() {
  for (const item of argv()) { return item; }
  return "";
}

function main() {
  for (const item of argv()) {
    if (item === "--echo-input") {
      write(bytes.toUtf8(payload()));
      write(readStdin());
      return 0;
    }
    if (item === "--ignore-input") { return 0; }
  }
  const data = payload();
  const binary = runSync(executable(), ["--echo-input"], { stdinBytes: data });
  if (binary.exitCode !== 0 || binary.stdout !== bytes.toUtf8(bytes.concat(data, data))) { return 1; }
  const text = runSync(executable(), ["--echo-input"], { stdin: "é" });
  if (text.exitCode !== 0 || text.stdout !== bytes.toUtf8(bytes.concat(data, bytes.fromUtf8("é")))) { return 2; }
  const ignored = runSync(executable(), ["--ignore-input"], { stdinBytes: data });
  if (ignored.exitCode !== 0 || ignored.stdout !== "") { return 3; }
  print(42);
  return 42;
}
