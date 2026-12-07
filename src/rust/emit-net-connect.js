export function emitNetAddress(host, input, fail) {
  return `let host = ${host}; let port: f64 = ${input};
    if host.is_empty() || port.fract() != 0.0 || !(0.0..=65535.0).contains(&port) {
      ${fail('"expected a host and a whole port in range"')}
    }
    let address = (host.as_ref(), port as u16);`;
}

export function emitTcpConnect([host, port, options], fail) {
  return `{
    ${emitNetAddress(host, port, fail)}
    let timeout: f64 = ${options === undefined ? "0.0" : `${options}.0`};
    ${validateTcpTimeout("timeout", fail)}
    if timeout == 0.0 { std::net::TcpStream::connect(address) } else {
      use std::net::ToSocketAddrs as _;
      let addresses = address.to_socket_addrs().unwrap_or_else(|error| { ${fail("error")} });
      let time = std::time::Duration::from_millis(timeout as u64);
      let started = std::time::Instant::now();
      let mut result = Err(std::io::Error::new(std::io::ErrorKind::AddrNotAvailable, "no socket addresses"));
      for address in addresses {
        let remaining = time.saturating_sub(started.elapsed());
        if remaining.is_zero() { ${fail('"connection timed out"')} }
        result = std::net::TcpStream::connect_timeout(&address, remaining);
        if result.is_ok() { break; }
      }
      result
    }
  }`;
}

export function validateTcpTimeout(value, fail) {
  return `if ${value}.fract() != 0.0 || ${value} < 0.0 || ${value} >= u64::MAX as f64 {
    ${fail('"expected a whole nonnegative timeout in milliseconds"')}
  }`;
}
