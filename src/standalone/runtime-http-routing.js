export const runtimeHttpRouting = `
fn http_handler(value: &V, operation: &str) -> Callable {
    let V::Callable(callback) = value else { fault(&format!("{operation}: expected an HTTP handler")); };
    if !callback.accepts(2) { fault(&format!("{operation}: handler must accept a request and response")); }
    callback.clone()
}

async fn invoke_http_handler(callback: Callable, args: Vec<V>, operation: &str) {
    let result = callback.invoke(args);
    if matches!(result, V::Task(_)) { drop(await_task(result, operation).await); }
}

pub fn http_route(args: Vec<V>) -> V {
    if !check_http_route(text(&args[0]), text(&args[1])) { fault("http.route: invalid method or path pattern"); }
    let handler = http_handler(&args[2], "http.route");
    V::record(vec![("method", args[0].clone()), ("path", args[1].clone()), ("handler", V::Callable(handler))])
}

pub fn http_router(args: Vec<V>) -> V {
    V::sequence(with_items(&args[0], |items| items.iter().map(|route| {
        if !check_http_route(text(&http_field(route, "method")), text(&http_field(route, "path"))) {
            fault("http.router: invalid method or path pattern");
        }
        http_handler(&http_field(route, "handler"), "http.router");
        route.clone()
    }).collect()))
}

fn find_route(routes: &V, input: &V) -> Option<(V, V)> {
    let method = http_field(input, "method");
    let target = http_field(input, "url");
    let target = text(&target);
    let path = target.split_once('?').map_or(target, |(path, _)| path);
    with_items(routes, |routes| routes.iter().find_map(|route| {
        if !equals(&method, &http_field(route, "method")) { return None; }
        let pattern = http_field(route, "path");
        let params = match_http_path(text(&pattern), path)?.into_iter()
            .map(|(key, value)| (key.to_owned(), V::text(value))).collect();
        Some((route.clone(), V::dictionary(params)))
    }))
}

pub fn http_match(args: Vec<V>) -> V { find_route(&args[0], &args[1]).map_or(V::Null, |(route, _)| route) }

pub fn http_handle(args: Vec<V>) -> V {
    let [routes, request, reply] = &args[..] else { unreachable!("http.handle arity"); };
    let Some((route, params)) = find_route(routes, request) else { return http_notFound(vec![reply.clone()]); };
    let input = V::record(vec![("method", http_field(request, "method")), ("url", http_field(request, "url")),
        ("headers", http_field(request, "headers")), ("body", http_field(request, "body")), ("params", params)]);
    let handler = http_handler(&http_field(&route, "handler"), "http.handle");
    drive_task(invoke_http_handler(handler, vec![input, reply.clone()], "http.handle"));
    V::Null
}

pub fn http_compose(args: Vec<V>) -> V {
    let handlers = with_items(&args[0], |items| items.iter().map(|value| V::Callable(http_handler(value, "http.compose"))).collect());
    V::closure(vec![Capture::Value(V::sequence(handlers))], 2, 2, |captures, args| {
        let reply = http_reply(&args[1]);
        let handlers = captures[0].value();
        with_items(&handlers, |items| {
            for callback in items {
                if reply.borrow().ended { break; }
                drive_task(invoke_http_handler(http_handler(callback, "http.compose"), args.clone(), "http.compose"));
            }
        });
        V::Null
    })
}
`;
