import { cancel, timeout, whenCancelled } from "jayess:async";
import { fromUtf8, length } from "jayess:bytes";
import * as net from "jayess:net";
import { includes, toLower } from "jayess:string";
import { beginUpload, readHead } from "./wire.js";

export function responseSize() {
  return 16 * 1024 * 1024;
}

export async function exchange(port, waitingForBody, upload, waitingForDrain, drain) {
  const socket = await net.connect("127.0.0.1", port, { timeoutMillis: 1000 });
  try {
    await beginUpload(socket, port);
    cancel(waitingForBody, "reading");
    await timeout(whenCancelled(upload), 3000);
    await net.write(socket, fromUtf8("42"));

    const head = await readHead(socket);
    if (!includes(head.text, " 200 ") || !includes(toLower(head.text), `content-length: ${responseSize()}\r\n`)) {
      throw "unexpected buffered response headers";
    }
    cancel(waitingForDrain, "writing");
    await timeout(whenCancelled(drain), 3000);
    var size = head.following;
    while (true) {
      const chunk = await net.read(socket);
      if (chunk === null) { break; }
      size = size + length(chunk);
    }
    return size;
  } finally {
    net.close(socket);
  }
}
