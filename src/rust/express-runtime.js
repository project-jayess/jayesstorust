import { expressRequest } from "../stdlib/express-request.js";
import { httpRequest } from "../stdlib/http-server.js";
import { exceptionMessage } from "./exception-payload.js";
import { expressShared } from "./express-shared.js";
import { expressUploadView } from "./express-upload-view.js";
import { httpReplyGuard } from "./emit-http-reply-guard.js";
import { rustType } from "./value-types.js";

export const expressRuntime = `${expressShared}${expressUploadView}
type ExpressInput = ${rustType(expressRequest)};
type ExpressRawRequest = ${rustType(httpRequest)};
type ExpressReply = ${rustType("httpReply")};
type ExpressFuture = std::pin::Pin<Box<dyn std::future::Future<Output = ExpressFlow>>>;
type ExpressHandler = std::rc::Rc<dyn Fn(ExpressInput, ExpressReply, Option<ExpressText>) -> ExpressFuture>;
type ExpressAppHandle = std::rc::Rc<ExpressApplication<ExpressHandler, ExpressWireControl>>;

struct ExpressNodeConnection { request: ExpressRawRequest, reply: ExpressReply }

impl ExpressConnection<ExpressHandler> for ExpressNodeConnection {
    fn ended(&self) -> bool { self.reply.borrow().3 }
    fn status(&self) -> u16 { self.reply.borrow().0 }
    fn header(&self, name: &str) -> Option<ExpressText> {
        self.request.borrow().2.borrow().get(name).cloned()
    }
    fn set_header(&self, name: &str, value: &str) {
        self.reply.borrow_mut().1.insert(name.to_owned(), value.to_owned());
    }
    fn add_header(&self, name: &str, value: &str) {
        self.reply.borrow_mut().5.push((name.to_owned(), value.to_owned()));
    }

    fn reset(&self, status: u16) {
        let mut reply = self.reply.borrow_mut();
        let mut headers = std::mem::take(&mut reply.1);
        let mut extra = std::mem::take(&mut reply.5);
        headers.retain(|name, _| express_keep_error_header(name));
        extra.retain(|(name, _)| express_keep_error_header(name));
        *reply = (status, headers, Vec::new(), false, None, extra);
    }

    fn finish(&self, status: u16, message: &[u8]) {
        let mut reply = self.reply.borrow_mut();
        reply.0 = status;
        reply.1.insert("content-type".into(), "text/plain; charset=utf-8".into());
        reply.2 = message.to_vec();
        reply.3 = true;
        reply.4.take();
    }

    fn parse(&self, parser: ExpressBodyParser) -> Result<ExpressParsedBody, String> {
        let request = self.request.borrow();
        if !request.2.borrow().get("content-type").is_some_and(|value| parser.accepts(value)) { return Ok(None); }
        let body = request.3.borrow();
        parser.parse(&body).map(Some).ok_or_else(|| "Invalid request body".into())
    }

    async fn call(&self, handler: &ExpressHandler, view: ExpressRequestView<'_>, error: Option<&str>) -> Result<ExpressFlow, String> {
        let input = {
            let raw = self.request.borrow();
            let params = view.params.iter().map(|&(key, value)| (key.into(), value.into())).collect();
            let query = view.query.iter().map(|(key, value)| (key.as_str().into(), value.as_str().into())).collect();
            let (form, files) = express_upload_view(view.uploads);
            std::rc::Rc::new(std::cell::RefCell::new((raw.0.clone(), view.url, raw.2.clone(), raw.3.clone(),
                std::rc::Rc::new(std::cell::RefCell::new(params)), view.base.into(), view.original.into(), view.parsed,
                std::rc::Rc::new(std::cell::RefCell::new(query)), view.locals, view.session, form, files)))
        };
        jayess_catch_future(async { handler(input, self.reply.clone(), error.map(Into::into)).await }).await
            .map_err(|payload| ${exceptionMessage("payload")}.unwrap_or("Internal Server Error").to_owned())
    }
}

async fn express_dispatch_request(layers: &[ExpressLayer<ExpressHandler>], incoming: ExpressIncoming, timeout: std::time::Duration) {
    use std::{cell::RefCell, rc::Rc};
    let ExpressIncoming { method, target, headers, body, client, mut reply } = incoming;
    let method: Rc<str> = method.into();
    let target: Rc<str> = target.into();
    let headers = Rc::new(RefCell::new(headers.into_iter().map(|(key, value)| (key.into(), value.into())).collect()));
    let request = Rc::new(RefCell::new((method.clone(), target.clone(), headers,
        Rc::new(RefCell::new(body)), Default::default())));
    let output: ExpressReply = Rc::new(RefCell::new((200, Default::default(), Vec::new(), false, None, Vec::new())));
    ${httpReplyGuard}
    let guard = DispatchReply(&output);
    let connection = ExpressNodeConnection { request, reply: output.clone() };
    let future = express_dispatch(layers, &method, &target, client, &connection);
    match express_live_handler(future, timeout, &mut reply, |time| jayess_suspend_local(Some(time), None)).await {
        None => return,
        Some(false) => { connection.reset(504); connection.finish(504, b"Handler deadline exceeded"); }
        Some(true) => (),
    }
    let (response, stream) = {
        let mut output = output.borrow_mut();
        let headers = std::mem::take(&mut output.1).into_iter().chain(std::mem::take(&mut output.5)).collect();
        (ExpressWireReply::new(output.0, headers, std::mem::take(&mut output.2)), output.4.take())
    };
    drop(guard);
    let stream = stream.map(|(source, chunk)| match source {
        JayessHttpSource::Native(read) => ExpressStream::Native(read, chunk),
        JayessHttpSource::Local(read) => ExpressStream::Local(read, chunk),
    });
    express_send_reply(reply, response, stream, method.as_ref() == "HEAD").await;
}
`;
