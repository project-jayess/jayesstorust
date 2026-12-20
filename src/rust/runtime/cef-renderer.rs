use jayess_cef_native::*;
use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
};

pub(crate) const INITIAL_SCRIPT: &str = "jayess-initial-script";
pub(crate) const POST_MESSAGE: &str = "jayess-post-message";

wrap_render_process_handler! {
    pub(crate) struct Renderer { scripts: Arc<Mutex<HashMap<i32, String>>> }
    impl RenderProcessHandler {
        fn on_browser_created(&self, browser: Option<&mut Browser>, extra_info: Option<&mut DictionaryValue>) {
            if let (Some(browser), Some(info)) = (browser, extra_info) {
                let script = CefString::from(&info.string(Some(&CefString::from(INITIAL_SCRIPT)))).to_string();
                self.scripts.lock().unwrap().insert(browser.identifier(), script);
            }
        }
        fn on_browser_destroyed(&self, browser: Option<&mut Browser>) {
            if let Some(browser) = browser { self.scripts.lock().unwrap().remove(&browser.identifier()); }
        }
        fn on_context_created(&self, browser: Option<&mut Browser>, frame: Option<&mut Frame>, context: Option<&mut V8Context>) {
            let (Some(browser), Some(frame), Some(context)) = (browser, frame, context) else { return; };
            if frame.is_main() == 0 { return; }
            let Some(script) = self.scripts.lock().unwrap().get(&browser.identifier()).cloned() else { return; };
            if script.is_empty() { return; }
            install(context, &script);
        }
    }
}

fn install(context: &V8Context, script: &str) {
    let Some(global) = context.global() else {
        return;
    };
    let Some(mut ipc) = v8_value_create_object(None, None) else {
        return;
    };
    let name = CefString::from("postMessage");
    let Some(mut post) = v8_value_create_function(Some(&name), Some(&mut Transport::new())) else {
        return;
    };
    use sys::cef_v8_propertyattribute_t as Property;
    let immutable = || {
        (Property::V8_PROPERTY_ATTRIBUTE_READONLY | Property::V8_PROPERTY_ATTRIBUTE_DONTDELETE)
            .into()
    };
    ipc.set_value_bykey(Some(&name), Some(&mut post), immutable());
    global.set_value_bykey(Some(&CefString::from("ipc")), Some(&mut ipc), immutable());
    let mut value = None;
    let mut exception = None;
    context.eval(
        Some(&CefString::from(script)),
        Some(&CefString::from("jayess:cef-bridge")),
        1,
        Some(&mut value),
        Some(&mut exception),
    );
}

wrap_v8_handler! {
    struct Transport;
    impl V8Handler {
        fn execute(&self, _name: Option<&CefString>, _object: Option<&mut V8Value>,
            arguments: Option<&[Option<V8Value>]>, _result: Option<&mut Option<V8Value>>,
            _exception: Option<&mut CefString>) -> i32 {
            if let Some(value) = arguments.and_then(|args| args.first()).and_then(Option::as_ref) {
                if value.is_string() != 0 { send(&CefString::from(&value.string_value())); }
            }
            1
        }
    }
}

fn send(text: &CefString) {
    let Some(frame) = v8_context_get_current_context().and_then(|context| context.frame()) else {
        return;
    };
    if frame.is_main() == 0 {
        return;
    }
    let Some(mut message) = process_message_create(Some(&CefString::from(POST_MESSAGE))) else {
        return;
    };
    let Some(args) = message.argument_list() else {
        return;
    };
    args.set_string(0, Some(text));
    frame.send_process_message(ProcessId::BROWSER, Some(&mut message));
}
