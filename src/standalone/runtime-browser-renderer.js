export const runtimeBrowserRenderer = `
fn browser_renderer_attach(attach: crate::jayess_browser_window::AttachRenderer, args: Vec<V>) -> V {
    let panel = number(&args[0]);
    let source = args[1].clone();
    let V::Callable(callback) = &source else { fault("Expected a renderer callback"); };
    if !callback.accepts(2) { fault("Renderer callbacks receive a window and frame"); }
    let callback = callback.clone();
    let owner = RefCell::new(None);
    V::Bool(attach(panel, Rc::new(move |host, frame| {
        let retained = owner.borrow_mut().get_or_insert_with(|| {
            let window = window_owner(host);
            check_write(&window_value(window.clone()), &source);
            window.retained.borrow_mut().renderer = Some(source.clone());
            window
        }).clone();
        let (width, height, viewport, scale, delta, closing) = *frame.borrow();
        if closing { retained.retained.borrow_mut().renderer = None; }
        let frame = V::record(vec![("width", V::Number(width)), ("height", V::Number(height)),
            ("viewportWidth", V::Number(viewport)), ("scaleFactor", V::Number(scale)),
            ("deltaSeconds", V::Number(delta)), ("closing", V::Bool(closing))]);
        let result = callback.invoke(vec![window_value(retained.clone()), frame]);
        if closing { release_window(&retained); }
        match result {
            V::Bool(result) => result,
            _ => fault("Renderer callbacks must return a boolean"),
        }
    })))
}
`;
