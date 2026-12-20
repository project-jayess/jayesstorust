macro_rules! embed_modules {
    ($name:ident; $($module:ident => $file:literal),+ $(,)?) => {
        fn $name() -> String {
            concat!($(
                "mod ", stringify!($module), " {\n",
                include_str!(concat!("../../../rust/runtime/", $file, ".rs")), "\n}\n",
            )+).to_owned()
        }
    };
}

embed_modules! {
    window_sources;
    jayess_desktop_launch => "desktop-launch",
    jayess_window => "window",
    jayess_window_callbacks => "window-callbacks",
    jayess_window_children => "window-children",
    jayess_window_dispatch => "window-dispatch",
    jayess_window_event => "window-event",
    jayess_window_frame => "window-frame",
    jayess_window_frame_schedule => "window-frame-schedule",
    jayess_window_input => "window-input",
    jayess_window_link => "window-link",
    jayess_window_loop => "window-loop",
    jayess_window_pacing => "window-pacing",
    jayess_window_pixels => "window-pixels",
    jayess_window_render_queue => "window-render-queue",
    jayess_window_renderer => "window-renderer",
}

embed_modules! { clipboard_sources; jayess_clipboard => "clipboard" }
embed_modules! { dialog_sources; jayess_dialog => "dialog" }

embed_modules! {
    webview_sources;
    jayess_webview => "webview",
    jayess_webview_engine => "webview-engine",
    jayess_webview_layout => "webview-layout",
    jayess_webgui => "webgui",
}

embed_modules! {
    browser_http_sources;
    jayess_webview_assets => "webview-assets",
    jayess_webview_byte_range => "webview-byte-range",
    jayess_webview_scripts => "webview-scripts",
    jayess_webview_ipc => "webview-ipc",
    jayess_webview_ipc_origin => "webview-ipc-origin",
    jayess_webview_ipc_script => "webview-ipc-script",
    jayess_webgui_chrome => "webgui-chrome",
}

embed_modules! {
    browser_window_sources;
    jayess_browser_window => "browser-window",
    jayess_webgui_options => "webgui-options",
    jayess_webgui_opacity => "webgui-opacity",
}

embed_modules! {
    cef_sources;
    jayess_cef => "cef",
    jayess_cef_process => "cef-process",
    jayess_cef_bootstrap => "cef-bootstrap",
    jayess_cef_renderer => "cef-renderer",
    jayess_cef_client => "cef-client",
    jayess_cef_child => "cef-child",
    jayess_cef_resources => "cef-resources",
    jayess_cef_macos_launch => "cef-macos-launch",
    jayess_cef_macos_app => "cef-macos-app",
    jayess_cef_macos_view => "cef-macos-view",
}

embed_modules! {
    media_sources;
    jayess_media => "media",
    jayess_media_frame => "media-frame",
    jayess_media_linux => "media-linux",
    jayess_media_linux_control => "media-linux-control",
    jayess_media_linux_frame => "media-linux-frame",
    jayess_media_windows => "media-windows",
    jayess_media_windows_frame => "media-windows-frame",
    jayess_media_windows_platform => "media-windows-platform",
}

pub fn desktop_sources(feature: &str) -> String {
    match feature {
        "winit" => window_sources(),
        "arboard" => clipboard_sources(),
        "rfd" => dialog_sources(),
        "wry" => webview_sources(),
        "browser-http" => browser_http_sources(),
        "browser-window" => browser_window_sources(),
        "cef" => cef_sources(),
        "jayess_cef_bundle.rs" => include_str!("../../../rust/build/jayess_cef_bundle.rs").into(),
        "jayess_cef_framework.rs" => include_str!("../../../rust/build/jayess_cef_framework.rs").into(),
        "jayess_cef_plist.rs" => include_str!("../../../rust/build/jayess_cef_plist.rs").into(),
        "native-media" => media_sources(),
        _ => String::new(),
    }
}
