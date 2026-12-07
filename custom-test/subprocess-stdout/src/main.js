import { waitSync } from "jayess:async";
import { equals, fromArray } from "jayess:bytes";
import { error, print, readStdin, write } from "jayess:console";
import { asNumber } from "jayess:json";
import { argv } from "jayess:process";
import { startsWith } from "jayess:string";
import { runBytes, runBytesSync, runJson, runJsonSync, runText, runTextSync } from "jayess:subprocess";
import { write_raw } from "rust:stdout-probe";

function child(mode) {
  switch (mode) {
    case "binary":
      write_raw(fromArray([255, 0, 42]), false);
      write_raw(fromArray([254]), true);
      return 0;
    case "text":
      write("café");
      write_raw(fromArray([254]), true);
      return 0;
    case "json": write("42"); return 0;
    case "stdin": write(readStdin()); return 0;
    case "failure":
      write_raw(fromArray([255]), false);
      error("child failed");
      return 7;
    case "binary error": write_raw(fromArray([255]), true); return 7;
    default: return 1;
  }
}

async function taskOutputs(executable) {
  const binary = await runBytes(executable, ["binary"]);
  const json = await runJson(executable, ["json"]);
  const prompt = await runText(executable, ["stdin"], { stdin: "é", timeoutMillis: 5000 });
  return equals(binary, fromArray([255, 0, 42])) && asNumber(json) === 42 && prompt === "é";
}

function failureDiagnostics(executable) {
  try { waitSync(runJson(executable, ["failure"])); return false; } catch (message) {
    if (message !== "child failed\n") { return false; }
  }
  try { runBytesSync(executable, ["binary error"]); return false; } catch (message) {
    if (message !== "�") { return false; }
  }
  try { runTextSync(executable, ["binary"]); return false; } catch (message) {
    if (!startsWith(message, "subprocess.runTextSync stdout:")) { return false; }
  }
  try { runJsonSync(executable, ["text"]); return false; } catch (message) {
    return startsWith(message, "json.parse:");
  }
}

function main() {
  var executable = "";
  for (const argument of argv()) {
    if (executable !== "") { return child(argument); }
    executable = argument;
  }
  if (!equals(runBytesSync(executable, ["binary"]), fromArray([255, 0, 42]))) { return 2; }
  if (runTextSync(executable, ["text"]) !== "café") { return 3; }
  if (asNumber(runJsonSync(executable, ["json"])) !== 42) { return 4; }
  if (!waitSync(taskOutputs(executable))) { return 5; }
  if (!failureDiagnostics(executable)) { return 6; }
  print(42);
  return 42;
}
