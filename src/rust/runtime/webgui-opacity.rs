use crate::jayess_window::WindowHandle;
use winit::window::Window;

pub(crate) fn apply(handle: &WindowHandle, opacity: f64) -> Result<(), String> {
    if opacity == 1.0 {
        return Ok(());
    }
    let window = {
        let state = handle.borrow();
        state
            .view
            .as_ref()
            .ok_or("Window is closed")?
            .window
            .clone()
    };
    set(&window, opacity)
}

#[cfg(windows)]
fn set(window: &Window, opacity: f64) -> Result<(), String> {
    use jayess_webgui_win32::Win32::UI::{
        Shell::SetWindowSubclass,
        WindowsAndMessaging::{
            GetWindowLongW, SetLayeredWindowAttributes, SetWindowLongW, GWL_EXSTYLE, LWA_ALPHA,
            WS_EX_LAYERED,
        },
    };
    use winit::raw_window_handle::{HasWindowHandle, RawWindowHandle};

    let handle = window.window_handle().map_err(|error| error.to_string())?;
    let RawWindowHandle::Win32(handle) = handle.as_raw() else {
        return Err("Window opacity requires a Win32 window".into());
    };
    let hwnd = handle.hwnd.get() as _;
    let alpha = (opacity * 255.0).round() as u8;
    // The winit window owns this HWND for the duration of the operation.
    unsafe {
        if SetWindowSubclass(hwnd, Some(preserve_layered_style), 1, 0) == 0 {
            return Err("Cannot install window opacity handler".into());
        }
        let style = GetWindowLongW(hwnd, GWL_EXSTYLE);
        SetWindowLongW(hwnd, GWL_EXSTYLE, style | WS_EX_LAYERED as i32);
        if SetLayeredWindowAttributes(hwnd, 0, alpha, LWA_ALPHA) == 0 {
            return Err(format!(
                "Cannot set window opacity: {}",
                std::io::Error::last_os_error()
            ));
        }
    }
    Ok(())
}

#[cfg(windows)]
unsafe extern "system" fn preserve_layered_style(
    window: jayess_webgui_win32::Win32::Foundation::HWND,
    message: u32,
    parameter: usize,
    data: isize,
    id: usize,
    _: usize,
) -> isize {
    use jayess_webgui_win32::Win32::UI::{
        Shell::{DefSubclassProc, RemoveWindowSubclass},
        WindowsAndMessaging::{
            GWL_EXSTYLE, STYLESTRUCT, WM_NCDESTROY, WM_STYLECHANGING, WS_EX_LAYERED,
        },
    };
    // winit can replace the extended style when showing or maximizing the window.
    if message == WM_STYLECHANGING && parameter as i32 == GWL_EXSTYLE {
        if let Some(styles) = unsafe { (data as *mut STYLESTRUCT).as_mut() } {
            styles.styleNew |= WS_EX_LAYERED;
        }
    }
    if message == WM_NCDESTROY {
        unsafe { RemoveWindowSubclass(window, Some(preserve_layered_style), id) };
    }
    unsafe { DefSubclassProc(window, message, parameter, data) }
}

#[cfg(target_os = "linux")]
fn set(window: &Window, opacity: f64) -> Result<(), String> {
    use jayess_webgui_x11::{
        protocol::xproto::{AtomEnum, ConnectionExt, PropMode},
        wrapper::ConnectionExt as _,
    };
    use winit::raw_window_handle::{HasWindowHandle, RawWindowHandle};

    let handle = window.window_handle().map_err(|error| error.to_string())?;
    let RawWindowHandle::Xlib(handle) = handle.as_raw() else {
        return Err("Window opacity requires an X11 window".into());
    };
    let window = u32::try_from(handle.window).map_err(|error| error.to_string())?;
    let (connection, _) = jayess_webgui_x11::connect(None).map_err(|error| error.to_string())?;
    let property = connection
        .intern_atom(false, b"_NET_WM_WINDOW_OPACITY")
        .map_err(|error| error.to_string())?
        .reply()
        .map_err(|error| error.to_string())?
        .atom;
    let alpha = (opacity * f64::from(u32::MAX)).round() as u32;
    let update = connection
        .change_property32(
            PropMode::REPLACE,
            window,
            property,
            AtomEnum::CARDINAL,
            &[alpha],
        )
        .map_err(|error| error.to_string())?;
    update.check().map_err(|error| error.to_string())
}

#[cfg(target_os = "macos")]
fn set(window: &Window, opacity: f64) -> Result<(), String> {
    use jayess_webgui_app_kit::NSView;
    use winit::raw_window_handle::{HasWindowHandle, RawWindowHandle};

    let handle = window.window_handle().map_err(|error| error.to_string())?;
    let RawWindowHandle::AppKit(handle) = handle.as_raw() else {
        return Err("Window opacity requires an AppKit window".into());
    };
    // Runs on the GUI thread while the winit window still owns the NSView.
    let view = unsafe { handle.ns_view.cast::<NSView>().as_ref() };
    let window = view.window().ok_or("Window has no AppKit host")?;
    window.setAlphaValue(opacity as _);
    Ok(())
}

#[cfg(not(any(windows, target_os = "linux", target_os = "macos")))]
fn set(_: &Window, _: f64) -> Result<(), String> {
    Err("Window opacity is unavailable on this platform".into())
}
