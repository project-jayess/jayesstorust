import { catchError, finallyDo, rejected, resolved, waitSync } from "jayess:async";

async function source(fail) {
  if (fail) { throw "recover"; }
  return 19;
}

export function verifyRecovery() {
  const state = { recoveries: 0, cleanups: 0 };
  const recover = (message = "") => {
    state.recoveries = state.recoveries + 1;
    if (message === "recover") { return resolved("ready"); }
    return 0;
  };
  const cleanup = async () => {
    await resolved(null);
    state.cleanups = state.cleanups + 1;
  };
  const pending = finallyDo(catchError(source(true), recover), cleanup);
  if (state.recoveries !== 0 || state.cleanups !== 0) { return 1; }
  if (waitSync(pending) !== "ready") { return 2; }
  if (waitSync(catchError(source(false), recover)) !== 19 || state.recoveries !== 1) { return 3; }
  if (waitSync(catchError(rejected("fallback"), recover)) !== 0 || state.recoveries !== 2) { return 12; }

  try { waitSync(finallyDo(rejected("original"), cleanup)); return 4; } catch (message) {
    if (message !== "original") { return 5; }
  }
  try { waitSync(finallyDo(rejected("original"), () => rejected("cleanup"))); return 6; } catch (message) {
    if (message !== "cleanup") { return 7; }
  }
  if (state.cleanups !== 2) { return 8; }
  return 0;
}
