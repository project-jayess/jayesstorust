#![cfg(target_os = "macos")]

use jayess_cef_native::{Browser, ImplBrowser, ImplBrowserHost, Rect, WindowInfo};
use jayess_webgui_app_kit::NSView;
use winit::{raw_window_handle::AppKitWindowHandle, window::Window};

pub(crate) fn attach(info: WindowInfo, window: &Window, handle: AppKitWindowHandle) -> WindowInfo {
    let size = window.inner_size().to_logical::<i32>(window.scale_factor());
    let rect = Rect {
        width: size.width,
        height: size.height,
        ..Default::default()
    };
    info.set_as_child(handle.ns_view.as_ptr(), &rect)
}

pub(crate) fn resize(browser: &Browser, [x, y, width, height]: [u32; 4]) {
    let Some(host) = browser.host() else {
        return;
    };
    // The CEF browser owns its NSView. Layout runs on the AppKit thread.
    let Some(view) = (unsafe { host.window_handle().cast::<NSView>().as_ref() }) else {
        return;
    };
    // The mounted host window keeps its content view alive during layout.
    let Some(parent) = (unsafe { view.superview() }) else {
        return;
    };
    let Some(window) = parent.window() else {
        return;
    };
    let scale = window.backingScaleFactor();
    let bounds = parent.bounds();
    let width = f64::from(width) / scale;
    let height = f64::from(height) / scale;
    let offset = f64::from(y) / scale;
    let y = if parent.isFlipped() {
        offset
    } else {
        bounds.size.height - offset - height
    };
    let mut frame = bounds;
    frame.origin.x += f64::from(x) / scale;
    frame.origin.y += y;
    frame.size.width = width;
    frame.size.height = height;
    view.setFrame(frame);
}
