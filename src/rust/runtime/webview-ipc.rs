use crate::jayess_webgui_chrome;
use crate::jayess_webview_ipc_origin::origin;
use crate::jayess_webview_ipc_script::INITIALIZE;
use crate::jayess_window::{WindowHandle, WindowState};
use jayess_webview_json as json;
use jayess_browser_http::{Request, Uri};
use std::{
    cell::RefCell,
    collections::VecDeque,
    panic::AssertUnwindSafe,
    rc::{Rc, Weak},
};

pub(crate) const MAX_MESSAGE: usize = 1024 * 1024;
pub(crate) const MAX_PENDING: usize = 64;
pub(crate) type Handler = Rc<dyn Fn(Rc<str>, Rc<str>) -> Rc<str>>;

pub(crate) enum Source<'a> {
    Packaged,
    Url(&'a str),
}

struct Job {
    document: String,
    id: u32,
    name: String,
    payload: String,
}

pub(crate) struct Bridge {
    origin: String,
    token: String,
    controls: Option<Weak<RefCell<WindowState>>>,
    pending: RefCell<VecDeque<Job>>,
    handler: RefCell<Option<Handler>>,
}

impl Bridge {
    pub(crate) fn new(source: Source<'_>, packaged: String, window: &WindowHandle) -> Option<Rc<Self>> {
        let origin = match source {
            Source::Packaged => packaged,
            Source::Url(address) => origin(&address.parse::<Uri>().ok()?)?,
        };
        Some(Rc::new(Self {
            origin,
            token: jayess_uuid::Uuid::new_v4().to_string(),
            controls: (!window.borrow().attributes.decorations).then(|| Rc::downgrade(window)),
            pending: RefCell::default(),
            handler: RefCell::default(),
        }))
    }

    pub(crate) fn initialization(&self) -> String {
        let origin = json::to_string(&self.origin).expect("serialize origin");
        let token = json::to_string(&self.token).expect("serialize token");
        let controls = self.controls.is_some();
        format!("({INITIALIZE})({origin}, {token}, {MAX_MESSAGE}, {MAX_PENDING}, {controls});")
    }

    pub(crate) fn receive(&self, request: Request<String>) {
        if request.body().len() > MAX_MESSAGE || !self.matches(request.uri()) {
            return;
        }
        let mut pending = self.pending.borrow_mut();
        if pending.len() == MAX_PENDING {
            return;
        }
        let Ok((token, document, id, name, payload)) =
            json::from_str::<(String, String, u32, String, String)>(request.body())
        else {
            return;
        };
        if token != self.token || (id == 0 && self.controls.is_none()) || name.is_empty() {
            return;
        }
        pending.push_back(Job {
            document,
            id,
            name,
            payload,
        });
    }

    pub(crate) fn set_handler(&self, handler: Handler) {
        *self.handler.borrow_mut() = Some(handler);
    }

    pub(crate) fn has_pending(&self) -> bool {
        !self.pending.borrow().is_empty()
    }

    pub(crate) fn dispatch(&self, address: &str, mut reply: impl FnMut(&str)) {
        let pending = std::mem::take(&mut *self.pending.borrow_mut());
        if !address.parse::<Uri>().is_ok_and(|uri| self.matches(&uri)) {
            return;
        }
        let origin = json::to_string(&self.origin).expect("serialize origin");
        for job in pending {
            if job.id == 0 {
                if let Some(window) = self.controls.as_ref().and_then(Weak::upgrade) {
                    jayess_webgui_chrome::dispatch(&window, &job.name);
                }
                continue;
            }
            let handler = self.handler.borrow().clone();
            let (ok, text) = match handler {
                Some(handler) => match std::panic::catch_unwind(AssertUnwindSafe(|| {
                    handler(job.name.into(), job.payload.into())
                })) {
                    Ok(text) => (true, text),
                    Err(_) => (false, Rc::from("Jayess request handler failed")),
                },
                None => (false, Rc::from("No Jayess request handler is registered")),
            };
            let arguments = json::to_string(&(job.document, job.id, ok, text.as_ref()))
                .expect("serialize WebGUI reply");
            reply(&format!(
                "if (location.protocol + '//' + location.host === {origin}) window.__jayessWebGuiReply?.(...{arguments});"
            ));
        }
    }

    pub(crate) fn clear(&self) {
        self.pending.borrow_mut().clear();
        self.handler.borrow_mut().take();
    }

    fn matches(&self, uri: &Uri) -> bool {
        origin(uri).as_deref() == Some(self.origin.as_str())
    }
}
