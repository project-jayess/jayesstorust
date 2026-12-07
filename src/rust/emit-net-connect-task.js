import { emitTcpConnect, validateTcpTimeout } from "./emit-net-connect.js";
import { emitControlledWorker } from "./emit-controlled-worker.js";

export function emitTcpConnectTask(name, [host, port, options, control, extra], fail) {
  const timed = name !== "connectWithCancellation";
  const token = timed ? extra : control;
  const timeout = timed ? control : "settings.0";
  const connect = emitTcpConnect(["host", "port", "settings"], fail);
  return `{
    let host = ${host}.to_string();
    let port = ${port};
    let settings = ${options};
    let limit: f64 = ${timeout};
    ${token === undefined ? "" : `let token = ${token};`}
    ${validateTcpTimeout("limit", fail)}
    ${timed ? validateTcpTimeout("settings.0", fail) : ""}
    ${token === undefined ? "" : `if let Some(reason) = token.get() { ${fail("reason")} }`}
    ${timed ? `if limit == 0.0 { ${fail('"connection timed out"')} }` : ""}
    let settings = (if settings.0 == 0.0 || (limit > 0.0 && settings.0 > limit) { limit } else { settings.0 },);
    ${emitControlledWorker(connect, { token: token === undefined ? undefined : "token", limit: "limit", fail,
      timeoutMessage: "connection timed out" })}
  }`;
}
