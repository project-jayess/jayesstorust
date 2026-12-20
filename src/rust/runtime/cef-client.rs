use crate::jayess_cef_process;
use crate::jayess_cef_renderer::POST_MESSAGE;
use crate::jayess_webview_ipc::{MAX_MESSAGE, MAX_PENDING};
use crate::jayess_window_link::is_http;
use jayess_browser_http::Request as HttpRequest;
use jayess_cef_native::*;
use std::{
    collections::VecDeque,
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, Mutex,
    },
};

#[derive(Default)]
pub(crate) struct Events {
    pub(crate) closed: AtomicBool,
    pub(crate) may_destroy: AtomicBool,
    pub(crate) loaded: AtomicBool,
    pub(crate) messages: Mutex<VecDeque<HttpRequest<String>>>,
}

wrap_client! {
    pub(crate) struct CefClient {
        events: Arc<Events>,
    }
    impl Client {
        fn life_span_handler(&self) -> Option<LifeSpanHandler> { Some(Lifespan::new(self.events.clone())) }
        fn load_handler(&self) -> Option<LoadHandler> { Some(Load::new(self.events.clone())) }
        fn request_handler(&self) -> Option<RequestHandler> { Some(Navigation::new()) }
        fn on_process_message_received(&self, _browser: Option<&mut Browser>, frame: Option<&mut Frame>,
            from: ProcessId, message: Option<&mut ProcessMessage>) -> i32 {
            let (Some(frame), Some(message)) = (frame, message) else { return 0; };
            if from != ProcessId::RENDERER || frame.is_main() == 0
                || CefString::from(&message.name()).to_string() != POST_MESSAGE { return 0; }
            let Some(args) = message.argument_list() else { return 1; };
            let data = CefString::from(&args.string(0)).to_string();
            let url = CefString::from(&frame.url()).to_string();
            let mut messages = self.events.messages.lock().unwrap();
            if messages.len() < MAX_PENDING && data.len() <= MAX_MESSAGE {
                if let Ok(request) = HttpRequest::builder().uri(url).body(data) { messages.push_back(request); }
            }
            1
        }
    }
}

wrap_life_span_handler! {
    struct Lifespan { events: Arc<Events> }
    impl LifeSpanHandler {
        fn on_after_created(&self, _browser: Option<&mut Browser>) { jayess_cef_process::browser_opened(); }
        fn do_close(&self, _browser: Option<&mut Browser>) -> i32 {
            self.events.may_destroy.store(true, Ordering::Release);
            0
        }
        fn on_before_close(&self, _browser: Option<&mut Browser>) {
            self.events.closed.store(true, Ordering::Release);
            jayess_cef_process::browser_closed();
        }
        fn on_before_popup(&self, _browser: Option<&mut Browser>, _frame: Option<&mut Frame>, _id: i32,
            _url: Option<&CefString>, _name: Option<&CefString>, _disposition: WindowOpenDisposition,
            _gesture: i32, _features: Option<&PopupFeatures>, _window: Option<&mut WindowInfo>,
            _client: Option<&mut Option<Client>>, _settings: Option<&mut BrowserSettings>,
            _info: Option<&mut Option<DictionaryValue>>, _access: Option<&mut i32>) -> i32 { 1 }
    }
}

wrap_load_handler! {
    struct Load { events: Arc<Events> }
    impl LoadHandler {
        fn on_load_start(&self, _browser: Option<&mut Browser>, frame: Option<&mut Frame>, _kind: TransitionType) {
            if frame.is_some_and(|frame| frame.is_main() != 0) { self.events.loaded.store(false, Ordering::Release); }
        }
        fn on_load_end(&self, _browser: Option<&mut Browser>, frame: Option<&mut Frame>, _code: i32) {
            if frame.is_some_and(|frame| frame.is_main() != 0 && CefString::from(&frame.url()).to_string() != "about:blank") {
                self.events.loaded.store(true, Ordering::Release);
            }
        }
    }
}

wrap_request_handler! {
    struct Navigation;
    impl RequestHandler {
        fn on_before_browse(&self, _browser: Option<&mut Browser>, _frame: Option<&mut Frame>,
            request: Option<&mut Request>, _gesture: i32, _redirect: i32) -> i32 {
            let Some(request) = request else { return 1; };
            let url = CefString::from(&request.url()).to_string();
            i32::from(url != "about:blank" && !is_http(&url))
        }
    }
}
