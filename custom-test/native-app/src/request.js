import * as bytes from "jayess:bytes";
import { write } from "jayess:console";
import { readBytesSync } from "jayess:fs";
import { writeBytes } from "jayess:fs/background";
import * as net from "jayess:net";
import { run, requireSuccess } from "jayess:subprocess";

export function processFile(path) {
  const input = readBytesSync(path);
  if (bytes.length(input) !== 1 || bytes.get(input, 0) > 63) { return 2; }
  write(bytes.toUtf8(bytes.fromArray([bytes.get(input, 0) * 2])));
  return 0;
}

export async function serve(socket, executable, path) {
  const request = await net.read(socket);
  if (request === null) { throw "client closed before sending its request"; }
  await writeBytes(path, request);
  const result = requireSuccess(await run(executable, ["--child", path], { timeoutMillis: 5000 }));
  await net.write(socket, bytes.fromUtf8(result.stdout));
}
