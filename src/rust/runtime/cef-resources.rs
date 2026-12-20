use crate::jayess_webview_assets::Assets;
use jayess_browser_http as http;
use jayess_cef_native::*;
use std::{
    borrow::Cow,
    io::{Cursor, Read},
    sync::{Arc, Mutex},
};

wrap_scheme_handler_factory! {
    pub(crate) struct AssetsHandler { assets: Arc<Assets> }
    impl SchemeHandlerFactory {
        fn create(&self, _browser: Option<&mut Browser>, _frame: Option<&mut Frame>, _scheme: Option<&CefString>,
            request: Option<&mut Request>) -> Option<ResourceHandler> {
            let request = request?;
            let mut translated = http::Request::builder()
                .uri(CefString::from(&request.url()).to_string())
                .method(CefString::from(&request.method()).to_string().as_str());
            let range = CefString::from(&request.header_by_name(Some(&CefString::from("Range")))).to_string();
            if !range.is_empty() { translated = translated.header(http::header::RANGE, range); }
            let response = self.assets.respond(translated.body(Vec::new()).ok()?);
            let (head, bytes) = response.into_parts();
            Some(Resource::new(head, Arc::new(Mutex::new(Cursor::new(bytes)))))
        }
    }
}

wrap_resource_handler! {
    struct Resource { head: http::response::Parts, bytes: Arc<Mutex<Cursor<Cow<'static, [u8]>>>> }
    impl ResourceHandler {
        fn open(&self, _request: Option<&mut Request>, handle: Option<&mut i32>, _callback: Option<&mut Callback>) -> i32 {
            if let Some(handle) = handle { *handle = 1; }
            1
        }
        fn response_headers(&self, response: Option<&mut Response>, length: Option<&mut i64>, _redirect: Option<&mut CefString>) {
            let Some(response) = response else { return; };
            response.set_status(i32::from(self.head.status.as_u16()));
            response.set_status_text(Some(&CefString::from(self.head.status.canonical_reason().unwrap_or(""))));
            let mut headers = CefStringMultimap::new();
            for (name, value) in &self.head.headers {
                if let Ok(value) = value.to_str() {
                    if name == http::header::CONTENT_TYPE {
                        let mime = value.split(';').next().unwrap_or(value);
                        response.set_mime_type(Some(&CefString::from(mime)));
                    }
                    headers.append(name.as_str(), value);
                }
            }
            response.set_header_map(Some(&mut headers));
            if let Some(length) = length { *length = self.bytes.lock().unwrap().get_ref().len() as i64; }
        }
        fn read(&self, output: *mut u8, to_read: i32, read: Option<&mut i32>, _callback: Option<&mut ResourceReadCallback>) -> i32 {
            let Some(read) = read else { return 0; };
            if to_read <= 0 || output.is_null() { return 0; }
            // CEF owns the writable destination and supplies its capacity for this call.
            let output = unsafe { std::slice::from_raw_parts_mut(output, to_read as usize) };
            *read = self.bytes.lock().unwrap().read(output).unwrap_or_default() as i32;
            i32::from(*read != 0)
        }
    }
}
