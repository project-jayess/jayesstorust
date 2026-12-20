import { join } from "jayess:array";
import { tcpConnect, tcpReadRuntime } from "../rust/tcp-runtime.js";
import { runtimeTcpEndpoints } from "./runtime-tcp-endpoints.js";
import { runtimeTcpConnect } from "./runtime-tcp-connect.js";
import { runtimeTcpIo } from "./runtime-tcp-io.js";
import { runtimeTcpCallbacks } from "./runtime-tcp-callbacks.js";
import { runtimeTcpSchedule } from "./runtime-tcp-schedule.js";

export function runtimeTcp() {
  return join([tcpConnect, tcpReadRuntime, runtimeTcpEndpoints,
    runtimeTcpConnect, runtimeTcpIo, runtimeTcpCallbacks, runtimeTcpSchedule], "");
}
