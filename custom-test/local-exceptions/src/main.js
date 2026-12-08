import { isArray } from "jayess:array";
import { isFinite } from "jayess:number";
import { print } from "jayess:console";
import { resolved, waitSync } from "jayess:async";

function rethrow() {
  const payload = [19, 23];
  const state = { cleaned: false };
  try {
    try { throw payload; }
    catch (value) { throw value; }
    finally { state.cleaned = true; }
  } catch (value) {
    if (!isArray(value)) { return false; }
    value[0] = value[0] + value[1];
    return value === payload && payload[0] === 42 && state.cleaned;
  }
}

function pendingValue() {
  try {
    try { throw 42; }
    finally {
      while (true) {
        try { throw false; }
        finally { break; }
      }
    }
  } catch (value) {
    if (isFinite(value)) { return value + 1; }
    return 0;
  }
}

function replacement() {
  try {
    try { throw [1]; }
    finally { throw "cleanup replaced the payload"; }
  } catch (value) {
    return value === "cleanup replaced the payload";
  }
}

function checkNull() {
  try { throw null; }
  catch (value) { return value === null; }
}

function ignorePayload() {
  try { throw { score: 42 }; }
  catch { return true; }
}

async function afterAwait() {
  try {
    try { throw 42; }
    finally { await resolved(null); }
  } catch (value) {
    return value === 42;
  }
}

function main() {
  if (!rethrow()) { return 1; }
  if (pendingValue() !== 43) { return 2; }
  if (!replacement()) { return 3; }
  if (!checkNull() || !ignorePayload()) { return 4; }
  if (!waitSync(afterAwait())) { return 5; }
  print(42);
  return 42;
}
