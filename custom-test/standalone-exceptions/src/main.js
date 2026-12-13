import { print } from "jayess:console";

function fail(value) { throw value; }

function receive(items) {
  try { fail(items); }
  catch (caught) {
    caught[0] = 19;
    return caught;
  }
  finally { items[1] = 23; }
}

function cleanupLoop() {
  var score = 0;
  for (var index = 0; index < 6; index++) {
    try {
      try {
        if (index === 0) { continue; }
        if (index === 1) { break; }
      } finally { score = score + 1; }
    } finally { score = score + 2; }
  }
  return score;
}

function override() {
  try { throw [1]; }
  finally { return 42; }
}

function main() {
  const items = [0, 0];
  const saved = receive(items);
  if (saved !== items || cleanupLoop() !== 6 || override() !== 42) { return 1; }
  try { fail(null); } catch { print(saved[0] + saved[1]); }
  return saved[0] + saved[1];
}
