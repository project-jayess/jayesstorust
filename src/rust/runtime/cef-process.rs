use crate::jayess_cef_renderer::Renderer;
use jayess_cef_native::{self as cef, args::Args, *};
use std::{
    cell::RefCell,
    ptr,
    sync::atomic::{AtomicUsize, Ordering},
    time::Duration,
};

#[cfg(windows)]
use crate::jayess_cef_bootstrap as bootstrap;

thread_local! { static PROFILE: RefCell<Option<jayess_cef_tempfile::TempDir>> = const { RefCell::new(None) }; }
static BROWSERS: AtomicUsize = AtomicUsize::new(0);

pub(crate) fn browser_opened() {
    BROWSERS.fetch_add(1, Ordering::Release);
}
pub(crate) fn browser_closed() {
    BROWSERS.fetch_sub(1, Ordering::Release);
}

wrap_app! {
    struct CefApp { renderer: RenderProcessHandler }
    impl App {
        fn on_before_command_line_processing(
            &self, _kind: Option<&CefString>, command: Option<&mut CommandLine>,
        ) {
            if let Some(command) = command {
                #[cfg(target_os = "linux")]
                command.append_switch_with_value(
                    Some(&CefString::from("ozone-platform")), Some(&CefString::from("x11")),
                );
                if std::env::var("JAYESS_CEF_SOFTWARE").as_deref() == Ok("1") {
                    command.append_switch(Some(&CefString::from("disable-gpu")));
                }
            }
        }
        fn render_process_handler(&self) -> Option<RenderProcessHandler> {
            Some(self.renderer.clone())
        }
        fn browser_process_handler(&self) -> Option<BrowserProcessHandler> {
            Some(HostPump::new())
        }
    }
}

// The window loop polls CEF on the main thread while there are active views.
wrap_browser_process_handler! { struct HostPump; impl BrowserProcessHandler {} }

fn app() -> App {
    CefApp::new(Renderer::new(Default::default()))
}

#[cfg(not(any(windows, target_os = "macos")))]
pub(crate) fn subprocess() -> Option<i32> { execute_subprocess(ptr::null_mut()) }

pub(crate) fn execute_subprocess(sandbox: *mut std::ffi::c_void) -> Option<i32> {
    let _ = cef::api_hash(cef::sys::CEF_API_VERSION_LAST, 0);
    let args = Args::new();
    let status = cef::execute_process(Some(args.as_main_args()), Some(&mut app()), sandbox.cast());
    if status >= 0 {
        return Some(status);
    }
    #[cfg(target_os = "linux")]
    crate::jayess_window_loop::use_x11();
    None
}

pub(crate) fn initialize() -> Result<(), String> {
    PROFILE.with(|active| {
        if active.borrow().is_some() {
            return Ok(());
        }
        let profile = jayess_cef_tempfile::tempdir().map_err(|error| error.to_string())?;
        let args = Args::new();
        #[cfg(windows)]
        let sandbox = bootstrap::sandbox()?;
        #[cfg(not(windows))]
        let sandbox = ptr::null_mut::<std::ffi::c_void>();
        let settings = Settings {
            // The default Linux pump also dispatches Chromium's native X11 events.
            external_message_pump: i32::from(cfg!(any(windows, target_os = "macos"))),
            command_line_args_disabled: 1,
            root_cache_path: CefString::from(profile.path().to_string_lossy().as_ref()),
            ..Default::default()
        };
        if cef::initialize(
            Some(args.as_main_args()),
            Some(&settings),
            Some(&mut app()),
            sandbox.cast(),
        ) == 0
        {
            return Err("Chromium initialization failed".into());
        }
        *active.borrow_mut() = Some(profile);
        Ok(())
    })
}

pub(crate) fn pump() {
    if PROFILE.with(|profile| profile.borrow().is_some()) {
        cef::do_message_loop_work();
    }
}

pub(crate) fn shutdown() {
    while BROWSERS.load(Ordering::Acquire) != 0 {
        // winit can post native destruction messages after the last handle is dropped.
        crate::jayess_window_loop::pump_pending();
        pump();
        std::thread::sleep(Duration::from_millis(4));
    }
    if let Some(_profile) = PROFILE.with(|profile| profile.borrow_mut().take()) {
        cef::shutdown();
    }
}
