import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import * as http from "jayess:http";
import { clearTimeout, setTimeout } from "jayess:timers";

function handler(request, reply) {
  if (http.getStatus(reply) !== 200) { throw "unexpected default status"; }
  http.setStatus(reply, 202);
  http.end(reply, "42");
  if (http.getStatus(reply) !== 202) { throw "unexpected final status"; }
}

function serve(server) {
  waitSync(http.dispatch(server));
}

function mark(progress) {
  progress.ticked = true;
}

function stop(server, progress) {
  if (!progress.ticked || http.state(server) !== "listening") {
    throw "unexpected listener state";
  }
  http.close(server);
}

function main() {
  const server = http.createServer(handler);
  const alias = server;
  if (http.state(alias) !== "listening") { return 1; }

  const url = `http://127.0.0.1:${http.localPort(server)}/`;
  const progress = { ticked: false };
  const later = setTimeout(mark, 60000, [progress]);
  setTimeout(serve, 0, [server]);
  const response = waitSync(http.request({ url, timeoutMillis: 2000 }));
  clearTimeout(later);
  if (response.statusCode !== 202 || http.text(response) !== "42") { return 2; }

  setTimeout(mark, 0, [progress]);
  setTimeout(stop, 10, [alias, progress]);
  try {
    waitSync(http.dispatch(server));
    return 3;
  } catch (message) {
    if (message !== "http.dispatch: server is closed") { return 4; }
  }
  if (http.state(server) !== "closed") { return 5; }
  print(42);
  return 42;
}
