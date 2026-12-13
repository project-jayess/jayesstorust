import { catchError, delay, finallyDo, rejected, retry, sleep, waitSync } from "jayess:async";

export function recover() {
  const reason = { score: 19 };
  var cleaned = false;
  var attempts = 0;
  const restored = catchError(rejected(reason), async error => {
    if (error !== reason) { return -1; }
    return await delay(error.score, 1);
  });
  const wrapped = finallyDo(restored, async () => {
    await sleep(1);
    cleaned = true;
  });
  const repeated = retry(async () => {
    attempts = attempts + 1;
    if (attempts === 1) { throw reason; }
    return await delay(23, 1);
  }, 2);
  if (cleaned || attempts !== 0) { return -1; }
  const sum = waitSync(wrapped) + waitSync(repeated);
  try {
    waitSync(finallyDo(rejected(reason), () => rejected("cleanup failed")));
    return -1;
  } catch (error) {
    return error === "cleanup failed" && cleaned && attempts === 2 ? sum : -1;
  }
}
