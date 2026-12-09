import {
  all, allSettledConcurrent, cancel, catchError, createCancellationToken, sleepWithCancellation,
} from "jayess:async";

export async function checkCancellation() {
  const token = createCancellationToken();
  const waiting = catchError(sleepWithCancellation(3000, token), reason => reason);
  const notify = async () => {
    cancel(token, "released");
    return true;
  };
  const [outcome, stopped] = await allSettledConcurrent([all([waiting]), notify()]);
  const values = outcome.value;
  if (values === null) { return false; }
  const [reason] = values;
  return reason === "released" && stopped.value === true;
}
