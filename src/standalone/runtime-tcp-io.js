export const runtimeTcpIo = `
fn accept_tcp(server: &TcpServer, operation: &str) -> io::Result<V> {
    open_endpoint(&server.socket, operation, |socket| socket.accept())
        .and_then(|(socket, _)| tcp_socket(socket))
}

pub fn net_accept(args: Vec<V>) -> V {
    captured_task(args, |args| async move {
        let active = TcpActivity::new(tcp_server(&args[0]));
        poll_network("net.accept", None, || accept_tcp(&active.0, "net.accept")).await
    })
}

fn tcp_read_task(args: Vec<V>, operation: &'static str) -> V {
    captured_task(args, move |args| async move {
        let token = args.get(1).map(|token| cancellation_token(token, operation));
        let socket = native_payload::<TcpEndpoint<TcpStream>>(&args[0], "tcpSocket");
        let bytes = poll_network(operation, token, || open_endpoint(&socket, operation, tcp_read)).await;
        bytes.map_or(V::Null, V::bytes)
    })
}

fn tcp_write_task(args: Vec<V>, operation: &'static str) -> V {
    captured_task(args, move |args| async move {
        let token = args.get(2).map(|token| cancellation_token(token, operation));
        let socket = native_payload::<TcpEndpoint<TcpStream>>(&args[0], "tcpSocket");
        let bytes = borrow_bytes(&args[1]).clone();
        let mut written = 0;
        poll_network(operation, token, || open_endpoint(&socket, operation, |socket| {
            while written < bytes.len() {
                let count = socket.write(&bytes[written..])?;
                if count == 0 { return Err(io::ErrorKind::WriteZero.into()); }
                written += count;
            }
            Ok(())
        })).await;
        V::Null
    })
}

pub fn net_read(args: Vec<V>) -> V { tcp_read_task(args, "net.read") }
pub fn net_write(args: Vec<V>) -> V { tcp_write_task(args, "net.write") }
pub fn net_readWithCancellation(args: Vec<V>) -> V { tcp_read_task(args, "net.readWithCancellation") }
pub fn net_writeWithCancellation(args: Vec<V>) -> V { tcp_write_task(args, "net.writeWithCancellation") }

macro_rules! sync_net {
    ($($sync:ident => $task:ident),+ $(,)?) => {
        $(pub fn $sync(args: Vec<V>) -> V { drive_task(await_task($task(args), stringify!($task))) })+
    };
}
sync_net! {
    net_connectSync => net_connect, net_acceptSync => net_accept, net_readSync => net_read, net_writeSync => net_write,
    net_connectWithCancellationSync => net_connectWithCancellation, net_connectWithTimeoutSync => net_connectWithTimeout,
    net_connectWithTimeoutAndCancellationSync => net_connectWithTimeoutAndCancellation,
    net_readWithCancellationSync => net_readWithCancellation, net_writeWithCancellationSync => net_writeWithCancellation,
    net_dispatchSync => net_dispatch,
}
`;
