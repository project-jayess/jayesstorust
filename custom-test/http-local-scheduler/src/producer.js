import { allSettledConcurrent, cancel, catchError, createCancellationToken, sleepWithCancellation } from "jayess:async";
import { sendTextStream } from "jayess:http";

async function nextChunk(state) {
  if (state.sent) { return null; }
  state.sent = true;

  const gate = createCancellationToken();
  const pending = catchError(sleepWithCancellation(1500, gate), reason => reason);
  const release = async () => { cancel(gate, "42"); };
  const [chunk] = await allSettledConcurrent([pending, release()]);
  if (chunk.value !== "42") { throw "producer did not resume"; }
  return chunk.value;
}

export async function handler(request, reply) {
  const state = { sent: false };
  await sendTextStream(reply, () => nextChunk(state), {}, 1);
}
