export const runtimeTcpCallbacks = `
struct TcpActivity(Rc<TcpServer>);

impl TcpActivity {
    fn new(server: Rc<TcpServer>) -> Self {
        server.activity.set(server.activity.get() + 1);
        Self(server)
    }
}

impl Drop for TcpActivity {
    fn drop(&mut self) { self.0.activity.set(self.0.activity.get() - 1); }
}

fn tcp_callback(server: &TcpServer) -> Callable {
    server.handler.borrow().clone().unwrap_or_else(|| fault("net.dispatch: listener already closed"))
}

async fn invoke_tcp_callback(callback: Callable, socket: V) -> V {
    let result = callback.invoke(vec![socket]);
    if matches!(result, V::Task(_)) { drop(await_task(result, "net.listen callback").await); }
    V::Null
}

pub fn net_listen(args: Vec<V>) -> V {
    let V::Callable(handler) = &args[2] else { fault("net.listen requires a callback"); };
    if !handler.accepts(1) { fault("net.listen requires a callback accepting a TCP socket"); }
    let scheduled = args.get(3).is_some_and(|options| {
        let V::Record(fields) = options else { fault("net.listen requires a fixed options record"); };
        let fields = fields.borrow();
        if fields.keys().any(|name| name != "scheduled") { fault("Invalid TCP listener option"); }
        match fields.get("scheduled") {
            None | Some(V::Bool(false)) => false,
            Some(V::Bool(true)) => true,
            _ => fault("net.listen: scheduled must be a boolean"),
        }
    });
    bind_tcp(&args, Some(handler.clone()), scheduled, "net.listen")
}

pub fn net_dispatch(args: Vec<V>) -> V {
    captured_task(args, |args| async move {
        let active = TcpActivity::new(tcp_server(&args[0]));
        let socket = poll_network("net.dispatch", None, || accept_tcp(&active.0, "net.dispatch")).await;
        invoke_tcp_callback(tcp_callback(&active.0), socket).await
    })
}
`;
