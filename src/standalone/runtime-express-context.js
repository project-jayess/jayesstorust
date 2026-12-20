export const runtimeExpressContext = `
struct ExpressContextView {
    store: ExpressContext,
    session: Option<ExpressSession>,
}

impl NativeOwner for ExpressContextView {
    fn enqueue_owners(&self, _: &mut Vec<Owner>) {}

    fn member(&self, receiver: &V, name: &str) -> Option<V> {
        let count = match name {
            "get" | "has" | "delete" => 1,
            "set" => 2,
            "regenerate" | "destroy" if self.session.is_some() => 0,
            _ => return None,
        };
        Some(V::closure(vec![Capture::Value(receiver.clone()), Capture::Value(V::text(name))], count, count as isize,
            |captures, args| {
                let receiver = captures[0].value();
                let view = native_payload::<ExpressContextView>(&receiver, "expressContext");
                let method = captures[1].value();
                let method = text(&method);
                if let Some(session) = &view.session {
                    if method == "regenerate" { session.rotate(); return V::Null; }
                    if method == "destroy" { session.destroy(); return V::Null; }
                }
                let key = text(&args[0]);
                match method {
                    "get" => view.store.borrow().get(key).cloned().map_or(V::Null, V::Json),
                    "has" => V::Bool(view.store.borrow().contains_key(key)),
                    "delete" => V::Bool(view.store.borrow_mut().remove(key).is_some()),
                    "set" => {
                        let value = match &args[1] {
                            V::Json(value) => value.clone(),
                            value => {
                                let V::Json(data) = json_parse(vec![json_stringify(vec![value.clone()])]) else { unreachable!() };
                                data
                            }
                        };
                        view.store.borrow_mut().insert(key.to_owned(), value);
                        V::Null
                    }
                    _ => unreachable!("Express context method"),
                }
            }))
    }
}

fn express_context(store: ExpressContext) -> V {
    V::retained_native("expressContext", ExpressContextView { store, session: None })
}

fn express_session_context(session: ExpressSession) -> V {
    V::retained_native("expressContext", ExpressContextView { store: session.values.clone(), session: Some(session) })
}

fn express_get_header(request: V) -> V {
    V::closure(vec![Capture::Value(request)], 1, 1, |captures, args| {
        request_header(&captures[0].value(), text(&args[0]))
    })
}
`;
