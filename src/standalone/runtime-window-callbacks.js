export const runtimeWindowCallbacks = `
type WindowCallback = Rc<dyn Fn(WindowEvent, WindowHandle)>;

struct WindowListener {
    name: Rc<str>,
    source: V,
    callback: WindowCallback,
}

struct WindowFrameTicket {
    owner: std::rc::Weak<DesktopWindow>,
    id: std::cell::Cell<u64>,
}

impl Drop for WindowFrameTicket {
    fn drop(&mut self) {
        if let Some(owner) = self.owner.upgrade() {
            owner.retained.borrow_mut().frames.remove(&self.id.get());
        }
    }
}

fn window_callback(value: &V, provided: usize) -> Callable {
    let V::Callable(callback) = value else { fault("Expected a window callback"); };
    if callback.minimum > provided { fault("Window callback has too many required parameters"); }
    callback.clone()
}

fn invoke_window_callback(callback: &Callable, values: Vec<V>) {
    if !matches!(callback.invoke_prefix(values), V::Null) { fault("Window callbacks must return null"); }
}

pub fn window_addEventListener(args: Vec<V>) -> V {
    let window = window_state(&args[0]);
    let source = args[2].clone();
    let name = desktop_string(&args[1]);
    let run = window_callback(&source, 2);
    check_write(&args[0], &source);
    let owner = Rc::downgrade(&window);
    let callback = crate::jayess_window_callbacks::add_listener(window.handle.clone(), name.clone(), Rc::new(move |event, _| {
        if let Some(owner) = owner.upgrade() { invoke_window_callback(&run, vec![window_event_value(&event), window_value(owner)]); }
    }));
    window.retained.borrow_mut().listeners.push(WindowListener { name, source: source.clone(), callback });
    source
}

pub fn window_removeEventListener(args: Vec<V>) -> V {
    let window = window_state(&args[0]);
    let name = text(&args[1]);
    let mut removed = 0.0;
    window.retained.borrow_mut().listeners.retain(|listener| {
        if listener.name.as_ref() != name || !equals(&listener.source, &args[2]) { return true; }
        removed += crate::jayess_window_callbacks::remove_listener(window.handle.clone(), listener.name.clone(), listener.callback.clone());
        false
    });
    V::Number(removed)
}

pub fn window_requestFrame(args: Vec<V>) -> V {
    let window = window_state(&args[0]);
    let source = &args[1];
    let run = window_callback(source, 1);
    check_write(&args[0], source);
    let ticket = Rc::new(WindowFrameTicket { owner: Rc::downgrade(&window), id: std::cell::Cell::new(0) });
    let scheduled = ticket.clone();
    let frame = crate::jayess_window_frame_schedule::request_frame(window.handle.clone(), Rc::new(move |_| {
        if let Some(owner) = scheduled.owner.upgrade() {
            owner.retained.borrow_mut().frames.remove(&scheduled.id.get());
            invoke_window_callback(&run, vec![window_value(owner)]);
        }
    }));
    if frame != 0.0 {
        ticket.id.set(frame as u64);
        window.retained.borrow_mut().frames.insert(ticket.id.get(), source.clone());
    }
    V::Number(frame)
}

pub fn window_cancelFrame(args: Vec<V>) -> V {
    V::Bool(crate::jayess_window_frame_schedule::cancel_frame(desktop_window(&args[0]), number(&args[1])))
}

pub fn window_dispatchEvents(args: Vec<V>) -> V {
    let handle = desktop_window(&args[0]);
    desktop_call("window.dispatchEvents", || {
        let events = if let Some(callback) = args.get(1) {
            let callback = window_callback(callback, 1);
            crate::jayess_window_dispatch::dispatch_events(handle, Rc::new(move |event| {
                invoke_window_callback(&callback, vec![window_event_value(&event)]);
            }))
        } else { crate::jayess_window_callbacks::dispatch_registered(handle) };
        desktop_windowEvents_value(events)
    })
}
`;
