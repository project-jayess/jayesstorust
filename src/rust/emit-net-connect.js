import { tcpAddressCheck, tcpConnectRuntime, tcpTimeoutCheck } from "./tcp-runtime.js";

export function emitNetAddress(host, input, fail) {
  return `${tcpAddressCheck}
    let host = ${host};
    let port: f64 = ${input};
    let address = tcp_address(&host, port).unwrap_or_else(|error| { ${fail("error")} });`;
}

export function emitTcpConnect([host, port, options], fail) {
  const timeout = options === undefined ? "0.0" : `${options}.0`;
  return `{
    ${emitNetAddress(host, port, fail)}
    ${tcpConnectRuntime}
    tcp_connect(address, ${timeout})
  }`;
}

export function validateTcpTimeout(value, fail) {
  return `{
    ${tcpTimeoutCheck}
    tcp_timeout(${value}).unwrap_or_else(|error| { ${fail("error")} });
  }`;
}
