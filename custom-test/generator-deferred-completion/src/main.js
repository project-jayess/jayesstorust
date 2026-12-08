import { catchError, delay, finallyDo, retry, waitSync } from "jayess:async";
import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* keep(task) {
  try { return task; }
  finally { yield "cleanup"; }
}

function retrieve(task) {
  const cursor = keep(task);
  const cleanup = next(cursor);
  const before = completion(cursor, task);
  const end = next(cursor);
  if (cleanup.value !== "cleanup" || before.done || before.value !== null || !end.done) { return null; }
  const result = completion(cursor, task);
  return result.value;
}

function prepare() {
  const state = { score: 19, calls: 0 };
  const read = async () => {
    await delay(null, 0);
    state.calls = state.calls + 1;
    return state.score;
  };
  return { task: read(), state };
}

function checkCapture() {
  const { task, state } = prepare();
  const returned = retrieve(task);
  if (returned === null || returned !== task || state.calls !== 0) { return false; }
  state.score = 42;
  return waitSync(returned) === 42 && state.calls === 1;
}

function checkComposition() {
  var attempts = 0;
  var cleanups = 0;
  const failed = retry(() => { attempts++; throw attempts; }, 2);
  const recovered = catchError(failed, reason => reason === 2 ? 42 : 0);
  const task = finallyDo(recovered, async () => {
    await delay(null, 0);
    cleanups++;
  });
  const returned = retrieve(task);
  if (returned === null || returned !== task || attempts !== 0 || cleanups !== 0) { return false; }
  return waitSync(returned) === 42 && attempts === 2 && cleanups === 1;
}

function checkSelectedCallback(useSimple) {
  const cursor = keep(delay(0, 0));
  const simple = async () => 42;
  const readsCursor = async () => {
    const step = next(cursor);
    return step.value === "cleanup" ? 42 : 0;
  };
  const selected = useSimple ? simple : readsCursor;
  const matches = useSimple ? selected === simple : selected === readsCursor;
  return matches && waitSync(selected()) === 42;
}

function main() {
  if (!checkCapture() || !checkComposition() || !checkSelectedCallback(false) || !checkSelectedCallback(true)) { return 1; }
  print(42);
  return 42;
}
