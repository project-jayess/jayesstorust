export const runtimeWindow = `
use crate::jayess_window::{self as window_host, WindowHandle};

#[derive(Default)]
struct WindowRetained {
    listeners: Vec<WindowListener>,
    frames: BTreeMap<u64, V>,
    renderer: Option<V>,
}

struct DesktopWindow {
    handle: WindowHandle,
    retained: RefCell<WindowRetained>,
}

impl NativeOwner for DesktopWindow {
    fn enqueue_owners(&self, pending: &mut Vec<Owner>) {
        let retained = self.retained.borrow();
        pending.extend(retained.listeners.iter().filter_map(|listener| listener.source.owner()));
        pending.extend(retained.frames.values().filter_map(V::owner));
        pending.extend(retained.renderer.iter().filter_map(V::owner));
    }
}

fn window_state(value: &V) -> Rc<DesktopWindow> { native_payload(value, "nativeWindow") }
fn desktop_window(value: &V) -> WindowHandle { window_state(value).handle.clone() }
fn window_value(value: Rc<DesktopWindow>) -> V { V::retained_shared("nativeWindow", value) }
pub(crate) fn desktop_arc_window(value: &V) -> std::sync::Arc<winit::window::Window> {
    window_host::native_window(&desktop_window(value))
}

fn window_owner(handle: WindowHandle) -> Rc<DesktopWindow> {
    Rc::new(DesktopWindow { handle, retained: RefCell::new(WindowRetained::default()) })
}

pub fn window_create(args: Vec<V>) -> V {
    desktop_call("window.create", || {
        let settings = with_object_fields(&args[0], |fields| (
            desktop_string(&desktop_field(fields, "title")),
            number(&desktop_field(fields, "width")),
            number(&desktop_field(fields, "height")),
            fields.get("frame").is_none_or(desktop_boolean),
        ));
        let handle = window_host::create(settings);
        window_value(window_owner(handle))
    })
}

fn release_window(window: &DesktopWindow) {
    let retained = std::mem::take(&mut *window.retained.borrow_mut());
    for listener in retained.listeners {
        crate::jayess_window_callbacks::remove_listener(window.handle.clone(), listener.name, listener.callback);
    }
}
pub fn window_close(args: Vec<V>) -> V {
    let window = window_state(&args[0]);
    window_host::close(window.handle.clone());
    release_window(&window);
    V::Null
}
pub fn window_run(args: Vec<V>) -> V {
    let window = window_state(&args[0]);
    desktop_call("window.run", || window_host::run(window.handle.clone()));
    release_window(&window);
    V::Null
}
`;
