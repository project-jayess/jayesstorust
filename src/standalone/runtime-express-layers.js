export const runtimeExpressLayers = `
fn express_enqueue_layers(layers: &[ExpressLayer<Callable>], pending: &mut Vec<Owner>) {
    let mut groups = vec![layers];
    while let Some(group) = groups.pop() {
        for layer in group {
            let actions = match layer {
                ExpressLayer::Route(_, _, actions) => actions.as_slice(),
                ExpressLayer::Middleware(_, action) | ExpressLayer::Error(_, action) => std::slice::from_ref(action),
                ExpressLayer::Mount(_, nested) => { groups.push(nested); continue; }
            };
            pending.extend(actions.iter().filter_map(|action| match action {
                ExpressAction::Callback(callback) => callback.owner(),
                ExpressAction::Parse(_) | ExpressAction::Middleware(_) => None,
            }));
        }
    }
}

fn express_action(receiver: &V, input: &V, error: bool) -> ExpressAction<Callable> {
    if !error && matches!(input, V::Native(native) if native.kind == "expressBodyParser") {
        return ExpressAction::Parse(*native_payload(input, "expressBodyParser"));
    }
    if !error && matches!(input, V::Native(native) if native.kind == "expressMiddleware") {
        return ExpressAction::Middleware(native_payload::<ExpressMiddleware>(input, "expressMiddleware").as_ref().clone());
    }
    let V::Callable(handler) = input else { fault("Expected an Express handler"); };
    let count = if error { 3 } else { 2 };
    if !handler.accepts(count) && !handler.accepts(count + 1) { fault("Invalid Express handler arguments"); }
    check_write(receiver, input);
    ExpressAction::Callback(handler.clone())
}

fn express_scoped(receiver: &V, name: &str, args: &[V]) -> ExpressLayer<Callable> {
    let path = if args.len() == 2 { text(&args[0]) } else { "/" };
    let prefix = express_prefix(path).unwrap_or_else(|| fault("Invalid Express mount path"));
    let handler = args.last().expect("Express middleware argument");
    if name == "onError" { return ExpressLayer::Error(prefix, express_action(receiver, handler, true)); }
    if matches!(handler, V::Native(native) if native.kind == "expressRouter") {
        check_write(receiver, handler);
        let router = express_state(handler);
        let layers = router.app.layers.borrow().clone().into();
        return ExpressLayer::Mount(prefix, layers);
    }
    ExpressLayer::Middleware(prefix, express_action(receiver, handler, false))
}

fn express_register(receiver: &V, name: &str, args: Vec<V>) -> V {
    let state = express_state(receiver);
    if state.app.running() { fault("Cannot register Express handlers while listening"); }
    let layer = if matches!(name, "use" | "onError") { express_scoped(receiver, name, &args) } else {
        let (method, path, handlers) = if name == "route" { (text(&args[0]), text(&args[1]), &args[2..]) }
            else { (name, text(&args[0]), &args[1..]) };
        let method = method.to_ascii_uppercase();
        let pattern = ExpressPattern::parse(&method, path).unwrap_or_else(|| fault("Invalid Express route method or path"));
        let actions = handlers.iter().map(|handler| express_action(receiver, handler, false)).collect();
        ExpressLayer::Route(method, pattern, actions)
    };
    state.app.layers.borrow_mut().push(layer);
    V::Null
}
`;
