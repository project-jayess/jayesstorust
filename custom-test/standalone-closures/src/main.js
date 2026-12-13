import { print } from "jayess:console";

function counter(start) {
  var score = start;
  return {
    read: () => score,
    nested: () => () => score,
    add: (...values) => {
      try {
        for (const value of values) {
          if (value === 0) { continue; }
          score = score + value;
        }
        return score;
      } finally {
        score++;
      }
    },
  };
}

function makeReaders() {
  const readers = { first: () => 0, second: () => 0 };
  for (var item of [19, 23]) {
    if (item === 19) { readers.first = () => item; }
    else { readers.second = () => item; }
  }
  return readers;
}

function main() {
  const tally = counter(17);
  const after = tally.nested();
  if (after() !== 17 || tally.add(20, 0, 4) !== 41 || after() !== 42) { return 1; }
  const readers = makeReaders();
  try {
    const result = () => { return readers.first() + readers.second(); };
    if (tally.read() !== result()) { return 1; }
    print(result());
    return result();
  } finally {
    if (tally.read() !== 42) { throw "Captured binding changed"; }
  }
}
