#![cfg(target_os = "macos")]

use jayess_cef_native::application_mac::{CefAppProtocol, CrAppControlProtocol, CrAppProtocol};
use jayess_cef_objc2::{
    define_class, msg_send,
    rc::{autoreleasepool, Retained},
    runtime::{AnyObject, Bool, NSObjectProtocol},
    ClassType, DefinedClass, MainThreadMarker, MainThreadOnly,
};
use jayess_webgui_app_kit::{NSApplication, NSEvent};
use std::cell::Cell;

define_class!(
    #[unsafe(super(NSApplication))]
    #[thread_kind = MainThreadOnly]
    #[ivars = Cell<Bool>]
    struct JayessCefApplication;

    impl JayessCefApplication {
        #[unsafe(method(sendEvent:))]
        fn send_event(&self, event: &NSEvent) {
            let previous = self.ivars().replace(Bool::YES);
            // AppKit dispatches events on the application thread.
            let _: () = unsafe { msg_send![super(self), sendEvent: event] };
            self.ivars().set(previous);
        }

        #[unsafe(method(terminate:))]
        fn terminate(&self, _sender: Option<&AnyObject>) {
            crate::jayess_browser_window::request_close_all();
        }
    }

    unsafe impl CrAppProtocol for JayessCefApplication {
        #[unsafe(method(isHandlingSendEvent))]
        fn is_handling_send_event(&self) -> Bool {
            self.ivars().get()
        }
    }

    unsafe impl CrAppControlProtocol for JayessCefApplication {
        #[unsafe(method(setHandlingSendEvent:))]
        fn set_handling_send_event(&self, value: Bool) {
            self.ivars().set(value);
        }
    }

    unsafe impl CefAppProtocol for JayessCefApplication {}
);

pub(crate) fn prepare() -> Result<(), String> {
    let _main = MainThreadMarker::new().ok_or("CEF must start on the AppKit main thread")?;
    autoreleasepool(|_| {
        let class = JayessCefApplication::class();
        // Register CEF's application class before winit initializes NSApplication.
        let app: Retained<NSApplication> = unsafe { msg_send![class, sharedApplication] };
        if !app.isKindOfClass(class) {
            return Err("AppKit started before the CEF application was registered".into());
        }
        Ok(())
    })
}
