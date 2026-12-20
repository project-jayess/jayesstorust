export const runtimeWebgui = `
fn desktop_webguiWindow_value(window: crate::jayess_browser_window::WebWindow) -> V {
    let retained = V::native_shared("webguiWindow", window);
    let run = V::closure(vec![Capture::Value(retained.clone())], 1, 1, |captures, args| {
        let window: crate::jayess_browser_window::WebWindow = native_payload(&captures[0].value(), "webguiWindow");
        let run = window.borrow().0.clone();
        V::Bool(run(desktop_string(&args[0])))
    });
    let on_request = V::closure(vec![Capture::Value(retained.clone())], 1, 1, |captures, args| {
        let window: crate::jayess_browser_window::WebWindow = native_payload(&captures[0].value(), "webguiWindow");
        let register = window.borrow().1.clone();
        let V::Callable(handler) = &args[0] else { fault("Expected a WebGUI request handler"); };
        if !handler.accepts(2) { fault("WebGUI request handlers receive a job name and payload"); }
        let handler = handler.clone();
        V::Bool(register(Rc::new(move |job, payload| {
            match handler.invoke(vec![V::Text(job), V::Text(payload)]) {
                V::Text(reply) => reply,
                _ => fault("WebGUI request handlers must return a string"),
            }
        })))
    });
    let attach = V::closure(vec![Capture::Value(retained.clone())], 2, 2, |captures, args| {
        let window: crate::jayess_browser_window::WebWindow = native_payload(&captures[0].value(), "webguiWindow");
        let attach = window.borrow().2.clone();
        browser_renderer_attach(attach, args)
    });
    let detach = V::closure(vec![Capture::Value(retained)], 0, 0, |captures, _| {
        let window: crate::jayess_browser_window::WebWindow = native_payload(&captures[0].value(), "webguiWindow");
        let detach = window.borrow().3.clone();
        V::Bool(detach())
    });
    V::record(vec![("run", run), ("onRequest", on_request), ("attachRenderer", attach), ("detachRenderer", detach)])
}

pub fn packed_webgui(bundle: crate::jayess_browser_window::Bundle) -> V {
    V::native_value("webguiBundle", bundle)
}

fn load_packed_browser(args: Vec<V>, operation: &str, load: impl FnOnce(crate::jayess_browser_window::Bundle, crate::jayess_webgui_options::Options) -> crate::jayess_browser_window::WebWindow) -> V {
    desktop_call(operation, || {
        let bundle = native_payload::<crate::jayess_browser_window::Bundle>(&args[0], "webguiBundle");
        desktop_webguiWindow_value(load(
            (*bundle).clone(), desktop_webguiOptions(&arg(&args, 1)),
        ))
    })
}
`;
