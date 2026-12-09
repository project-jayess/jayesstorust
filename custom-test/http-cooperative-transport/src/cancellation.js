import { allSettledConcurrent, cancel, createCancellationToken, spawn, timeout, waitSync, whenCancelled, withCancellation } from "jayess:async";
import { fromUtf8 } from "jayess:bytes";
import * as http from "jayess:http";
import * as net from "jayess:net";
import { includes } from "jayess:string";
import { beginUpload, readHead } from "./wire.js";

async function cancelledClient(port, waiting, upload) {
  const socket = await net.connect("127.0.0.1", port, { timeoutMillis: 1000 });
  try {
    await beginUpload(socket, port);
    cancel(waiting, "reading");
    await timeout(whenCancelled(upload), 3000);
    await net.write(socket, fromUtf8("42"));
    const reply = await readHead(socket);
    return includes(reply.text, " 500 ");
  } finally {
    net.close(socket);
  }
}

async function stopRead(waiting, stop) {
  await whenCancelled(waiting);
  cancel(stop, "upload cancelled");
}

async function serve(server, stop, upload) {
  try {
    await withCancellation(http.dispatch(server), stop);
    return false;
  } catch (message) {
    cancel(upload, "finish the abandoned upload");
    return message === "upload cancelled";
  }
}

export function checkCancellation(server) {
  const waiting = createCancellationToken();
  const stop = createCancellationToken();
  const upload = createCancellationToken();
  const client = spawn(cancelledClient, [http.localPort(server), waiting, upload]);
  const [dispatch, reply] = waitSync(allSettledConcurrent([
    timeout(serve(server, stop, upload), 5000), client, timeout(stopRead(waiting, stop), 4000),
  ]));
  return dispatch.value === true && reply.value === true;
}
