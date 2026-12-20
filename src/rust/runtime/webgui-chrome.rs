use crate::jayess_window::{self as window, WindowHandle};
use winit::window::WindowButtons;

pub(crate) fn dispatch(handle: &WindowHandle, action: &str) {
    let (native, buttons) = {
        let state = handle.borrow();
        let Some(view) = state
            .view
            .as_ref()
            .filter(|_| !state.closing && !state.attributes.decorations)
        else {
            return;
        };
        (view.window.clone(), state.attributes.enabled_buttons)
    };
    match action {
        "drag" => {
            let _ = native.drag_window();
        }
        "minimize" if buttons.contains(WindowButtons::MINIMIZE) => native.set_minimized(true),
        "toggleMaximize" if buttons.contains(WindowButtons::MAXIMIZE) => {
            native.set_maximized(!native.is_maximized());
        }
        "close" if buttons.contains(WindowButtons::CLOSE) => window::request_close(handle.clone()),
        _ => {}
    }
}
