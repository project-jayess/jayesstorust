import { resolved, rejected, sleep } from "jayess:async";

function nextExtra(history) {
  history.defaults = history.defaults + 1;
  return 1;
}

export function pendingRead(history) {
  var amount = 0;
  const read = async function ({ extra } = { extra: nextExtra(history) }) {
    try {
      await sleep(1);
      return amount + extra;
    } finally {
      await resolved(null);
      history.cleanups = history.cleanups + 1;
    }
  };
  const task = read();
  amount = 19;
  return task;
}

export async function loopWithCleanup(history) {
  for (var index = 0; index < 3; index++) {
    try {
      await sleep(1);
      if (index === 0) { continue; }
      break;
    } finally {
      await resolved(null);
      history.cleanups = history.cleanups + 1;
    }
  }

  try {
    await rejected(history);
  } catch (reason) {
    await sleep(1);
    if (reason !== history) { return -1; }
  }
  return history.cleanups;
}
