import { fromUtf8, length, toUtf8 } from "jayess:bytes";
import * as net from "jayess:net";
import { includes, slice, toLower } from "jayess:string";

export function largeChunkSize() {
  return 16 * 1024 * 1024;
}

export async function openResponse(port, path) {
  const socket = await net.connect("127.0.0.1", port, { timeoutMillis: 1000 });
  try {
    await net.write(socket, fromUtf8(
      `GET ${path} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nConnection: close\r\n\r\n`
    ));
    return socket;
  } catch (reason) {
    net.close(socket);
    throw reason;
  }
}

export async function readLead(socket) {
  var start = "";
  while (!includes(start, "\r\n4\r\nlead\r\n")) {
    const bytes = await net.read(socket);
    if (bytes === null) { throw "response ended before its first producer chunk"; }
    start = `${start}${toUtf8(bytes)}`;
  }
  if (!includes(start, " 200 ") || !includes(toLower(start), "transfer-encoding: chunked\r\n")) {
    throw "expected a chunked HTTP response";
  }
  return start;
}

export async function drainResponse(socket, start) {
  var bytes = length(fromUtf8(start));
  var tail = keepTail(start);
  while (true) {
    const data = await net.read(socket);
    if (data === null) { break; }
    bytes = bytes + length(data);
    tail = keepTail(`${tail}${toUtf8(data)}`);
  }
  return { bytes, tail };
}

function keepTail(text) {
  return slice(text, length(fromUtf8(text)) - 32);
}
