export const tcpAddressCheck = `
fn tcp_address(host: &str, port: f64) -> std::io::Result<(&str, u16)> {
    if host.is_empty() || port.fract() != 0.0 || !(0.0..=65535.0).contains(&port) {
        return Err(std::io::Error::new(std::io::ErrorKind::InvalidInput, "expected a host and a whole port in range"));
    }
    Ok((host, port as u16))
}
`;

export const tcpTimeoutCheck = `
fn tcp_timeout(millis: f64) -> std::io::Result<std::time::Duration> {
    if millis.fract() != 0.0 || millis < 0.0 || millis >= u64::MAX as f64 {
        return Err(std::io::Error::new(std::io::ErrorKind::InvalidInput, "expected a whole nonnegative timeout in milliseconds"));
    }
    Ok(std::time::Duration::from_millis(millis as u64))
}
`;

export const tcpConnect = `
fn tcp_connect(address: (&str, u16), millis: f64) -> std::io::Result<std::net::TcpStream> {
    use std::net::{TcpStream, ToSocketAddrs};
    let timeout = tcp_timeout(millis)?;
    if timeout.is_zero() { return TcpStream::connect(address); }
    let addresses = address.to_socket_addrs()?;
    let started = std::time::Instant::now();
    let mut result = Err(std::io::Error::new(std::io::ErrorKind::AddrNotAvailable, "no socket addresses"));
    for address in addresses {
        let remaining = timeout.saturating_sub(started.elapsed());
        if remaining.is_zero() {
            return Err(std::io::Error::new(std::io::ErrorKind::TimedOut, "connection timed out"));
        }
        result = TcpStream::connect_timeout(&address, remaining);
        if result.is_ok() { break; }
    }
    result
}
`;

export const tcpConnectRuntime = `${tcpTimeoutCheck}${tcpConnect}`;

export const tcpReadRuntime = `
fn tcp_read(socket: &mut std::net::TcpStream) -> std::io::Result<Option<Vec<u8>>> {
    let mut bytes = vec![0_u8; 8192];
    let count = std::io::Read::read(socket, &mut bytes)?;
    if count == 0 { return Ok(None); }
    bytes.truncate(count);
    Ok(Some(bytes))
}
`;
