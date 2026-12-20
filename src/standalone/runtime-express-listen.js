export const runtimeExpressListen = `
struct ExpressListenSettings {
    server: V,
    concurrency: usize,
    handler: std::time::Duration,
    shutdown: ExpressShutdown,
    headers: std::time::Duration,
    body: std::time::Duration,
    uploads: Option<ExpressIngest>,
}

fn express_server_settings(input: &V) -> ExpressListenSettings {
    let mut maximum = 32.0;
    let mut handler = EXPRESS_HANDLER_TIMEOUT;
    let mut shutdown = EXPRESS_SHUTDOWN_TIMEOUT;
    let mut headers = EXPRESS_HEADER_TIMEOUT;
    let mut body = EXPRESS_BODY_TIMEOUT;
    let mut uploads = None;
    let settings = if matches!(input, V::Number(_)) { V::record(vec![("port", input.clone())]) } else {
        let V::Record(record) = input else { fault("Express listen expects a port or server options"); };
        let mut fields = Vec::new();
        for (name, value) in record.entries() {
            match name.as_str() {
                "maxConcurrentRequests" => maximum = number(&value),
                "handlerTimeoutMillis" => handler = number(&value),
                "shutdownTimeoutMillis" => shutdown = number(&value),
                "headerTimeoutMillis" => headers = number(&value),
                "bodyTimeoutMillis" => body = number(&value),
                "uploads" => uploads = Some(native_payload::<ExpressIngest>(&value, "expressUploads").as_ref().clone()),
                _ => fields.push((name, value)),
            }
        }
        V::record_entries(fields)
    };
    let concurrency = express_concurrency(maximum)
        .unwrap_or_else(|| fault("maxConcurrentRequests must be a whole number between 1 and 1024"));
    let handler = express_duration(handler).unwrap_or_else(|| fault("Invalid handlerTimeoutMillis"));
    let shutdown = express_duration(shutdown).unwrap_or_else(|| fault("Invalid shutdownTimeoutMillis"));
    let headers = express_duration(headers).unwrap_or_else(|| fault("Invalid headerTimeoutMillis"));
    let body = express_duration(body).unwrap_or_else(|| fault("Invalid bodyTimeoutMillis"));
    ExpressListenSettings { server: settings, concurrency, handler, shutdown: ExpressShutdown::new(shutdown), headers, body, uploads }
}

fn express_ready(ready: &V, server: &ExpressWireControl, shutdown: &ExpressShutdown) {
    let V::Callable(ready) = ready else { fault("Express listen requires a callback"); };
    if ready.minimum > 2 { fault("Express listen provides port and stop arguments"); }
    let port = V::Number(server.port.into());
    let server = V::native_value("expressWireControl", server.clone());
    let control = V::native_value("expressShutdown", shutdown.clone());
    let stop = V::closure(vec![Capture::Value(server), Capture::Value(control)], 0, 0, |captures, _| {
        native_payload::<ExpressShutdown>(&captures[1].value(), "expressShutdown").begin();
        native_payload::<ExpressWireControl>(&captures[0].value(), "expressWireControl").close();
        V::Null
    });
    if matches!(ready.invoke_prefix(vec![port, stop]), V::Task(_)) { fault("Express listen requires a synchronous callback"); }
}

fn express_listen(receiver: &V, args: Vec<V>) -> V {
    let state = express_state(receiver);
    let app = &state.app;
    if app.running() { fault("Express app is already listening"); }
    let settings = express_server_settings(&args[0]);
    let (host, port, maximum, tls) = http_server_options(Some(&settings.server));
    io_result(tcp_address(&host, port), "express.listen");
    let tls = tls.map(|tls| io_result(express_tls(&tls.certificate, &tls.private_key), "express.listen"));
    let options = ExpressWireSettings { maximum, concurrency: settings.concurrency, headers: settings.headers, body: settings.body,
        drain: settings.shutdown.timeout, uploads: settings.uploads };
    let mut server = io_result(ExpressWireServer::bind(&host, port as u16, tls, options), "express.listen");
    let layers = V::retained_native("expressLayers", ExpressLayers(app.layers.borrow().clone()));
    let dispatch: Rc<ExpressLayers> = native_payload(&layers, "expressLayers");
    let _listening = app.listening(server.control.clone(), settings.shutdown.clone());
    if let Some(ready) = args.get(1) { express_ready(ready, &server.control, &settings.shutdown); }
    drive_task(express_serve(settings.concurrency, || server.control.listening(), || async {
        if let Some(request) = server.next().await { express_dispatch_request(&dispatch.0, request, settings.handler).await; }
    }, &settings.shutdown, |time| suspend_task(Some(time), None)));
    io_result(server.finish(), "express.listen");
    V::Number(0.0)
}
`;
