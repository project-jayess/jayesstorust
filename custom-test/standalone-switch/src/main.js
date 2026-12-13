import { print } from "jayess:console";

function observed(log, value) {
  log.reads = log.reads + 1;
  return value;
}

function main() {
  const log = { reads: 0, selected: 0, cleanup: 0 };
  switch (observed(log, 2)) {
    default: return 1;
    case observed(log, 1): return 2;
    case observed(log, 2):
      const selected = 3;
      log.selected = selected;
    case observed(log, 2): return 3;
  }
  if (log.reads !== 3 || log.selected !== 3) { return 4; }

  var total = 0;
  for (var index = 0; index < 3; index++) {
    switch (index) {
      case 0:
        try { continue; } finally { log.cleanup = log.cleanup + 1; }
      case 1:
        try { break; } finally { total = total + 19; }
      default:
        total = total + 21;
    }
    total = total + 1;
  }
  if (log.cleanup !== 1) { return 5; }
  print(total);
  return total;
}
