import { concat, fromUtf8, length, toUtf8 } from "jayess:bytes";
import * as net from "jayess:net";
import { includes, indexOf } from "jayess:string";

export async function readHead(socket) {
  var bytes = fromUtf8("");
  var boundary = -1;
  while (boundary < 0) {
    const chunk = await net.read(socket);
    if (chunk === null) { throw "connection closed before response headers"; }
    bytes = concat(bytes, chunk);
    boundary = indexOf(toUtf8(bytes), "\r\n\r\n");
  }
  return { text: toUtf8(bytes), following: length(bytes) - boundary - 4 };
}

export async function beginUpload(socket, port) {
  const headers = `POST / HTTP/1.0\r\nHost: 127.0.0.1:${port}\r\nContent-Length: 2\r\nExpect: 100-continue\r\nConnection: close\r\n\r\n`;
  await net.write(socket, fromUtf8(headers));
  const interim = await readHead(socket);
  if (!includes(interim.text, " 100 ")) { throw "expected 100 Continue"; }
}
