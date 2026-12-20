export const runtimeExpressApp = `
struct ExpressState {
    app: ExpressApplication<Callable, ExpressWireControl>,
    router: bool,
}

impl NativeOwner for ExpressState {
    fn enqueue_owners(&self, pending: &mut Vec<Owner>) {
        express_enqueue_layers(&self.app.layers.borrow(), pending);
    }

    fn member(&self, receiver: &V, name: &str) -> Option<V> {
        let (minimum, maximum) = match name {
            "route" => (3, -1),
            "get" | "post" | "put" | "patch" | "delete" | "head" | "options" => (2, -1),
            "use" | "onError" => (1, 2),
            "listen" if !self.router => (1, 2),
            "close" if !self.router => (0, 0),
            _ => return None,
        };
        Some(V::closure(vec![Capture::Value(receiver.clone()), Capture::Value(V::text(name))], minimum, maximum,
            |captures, args| {
                let receiver = captures[0].value();
                match text(&captures[1].value()) {
                    "listen" => express_listen(&receiver, args),
                    "close" => express_close(&receiver),
                    name => express_register(&receiver, name, args),
                }
            }))
    }
}

pub fn express_default(_: Vec<V>) -> V { express_express(Vec::new()) }

pub fn express_express(_: Vec<V>) -> V {
    V::retained_native("expressApp", ExpressState { app: ExpressApplication::new(), router: false })
}

#[allow(non_snake_case)]
pub fn express_Router(_: Vec<V>) -> V {
    V::retained_native("expressRouter", ExpressState { app: ExpressApplication::new(), router: true })
}

fn express_state(receiver: &V) -> Rc<ExpressState> {
    if matches!(receiver, V::Native(native) if native.kind == "expressRouter") {
        return native_payload(receiver, "expressRouter");
    }
    native_payload(receiver, "expressApp")
}

fn express_close(receiver: &V) -> V {
    let state = express_state(receiver);
    let server = state.app.server.borrow().clone();
    if let Some((server, shutdown)) = server { shutdown.begin(); server.close(); }
    V::Null
}

pub fn express_json(_: Vec<V>) -> V { V::native_value("expressBodyParser", ExpressBodyParser::Json) }
pub fn express_urlencoded(_: Vec<V>) -> V { V::native_value("expressBodyParser", ExpressBodyParser::Form) }

#[allow(non_snake_case)]
pub fn express_bodyJson(args: Vec<V>) -> V { http_json(args) }
`;
