export const expressWireRequest = `
type ExpressBody = express_body_util::Limited<express_hyper::body::Incoming>;
type ExpressReplySender = express_tokio::sync::oneshot::Sender<ExpressWireReply>;
type ExpressUploadFuture = std::pin::Pin<Box<dyn std::future::Future<Output = Result<JayessHttpUploads, u16>> + Send>>;
type ExpressIngest = std::sync::Arc<dyn Fn(ExpressBody, String, usize) -> ExpressUploadFuture + Send + Sync>;

struct ExpressIncoming {
    method: String,
    target: String,
    headers: std::collections::BTreeMap<String, String>,
    body: Vec<u8>,
    client: ExpressClient,
    reply: ExpressReplySender,
}

struct ExpressWireSettings {
    maximum: usize,
    concurrency: usize,
    headers: std::time::Duration,
    body: std::time::Duration,
    drain: std::time::Duration,
    uploads: Option<ExpressIngest>,
}

struct ExpressWireService {
    settings: ExpressWireSettings,
    requests: express_tokio::sync::mpsc::Sender<ExpressIncoming>,
    slots: std::sync::Arc<express_tokio::sync::Semaphore>,
}

impl ExpressWireService {
    async fn request(&self, request: express_hyper::Request<express_hyper::body::Incoming>, peer: std::net::IpAddr, secure: bool)
        -> express_hyper::Response<ExpressSendBody> {
        let (head, body) = request.into_parts();
        let receive = async {
            let permit = self.slots.clone().acquire_owned().await.map_err(|_| 503_u16)?;
            let (body, uploads) = express_read_request(body, &head.headers, &self.settings).await?;
            Ok::<_, u16>((permit, body, uploads))
        };
        let (permit, body, uploads) = match express_receive_before(self.settings.body, receive).await {
            Ok(received) => received,
            Err(status) => return ExpressWireReply::rejection(status).response(None, None),
        };
        let target = head.uri.path_and_query().map_or_else(|| head.uri.to_string(), |target| target.as_str().to_owned());
        let mut headers = std::collections::BTreeMap::new();
        for (name, value) in &head.headers {
            if let Ok(value) = value.to_str() { headers.insert(name.as_str().to_owned(), value.to_owned()); }
        }
        let (reply, response) = express_tokio::sync::oneshot::channel();
        let client = ExpressClient { ip: Some(peer), secure, uploads: uploads.clone() };
        let incoming = ExpressIncoming { method: head.method.to_string(), target, headers, body, client, reply };
        let reply = match self.requests.send(incoming).await {
            Ok(()) => response.await.unwrap_or_else(|_| ExpressWireReply::rejection(503)),
            Err(_) => ExpressWireReply::rejection(503),
        };
        reply.response(Some(permit), uploads)
    }
}

async fn express_receive_before<T>(timeout: std::time::Duration, future: impl std::future::Future<Output = Result<T, u16>>)
    -> Result<T, u16> {
    if timeout.is_zero() { return future.await; }
    express_tokio::time::timeout(timeout, future).await.map_err(|_| 408_u16)?
}

async fn express_read_request(body: express_hyper::body::Incoming, headers: &express_hyper::HeaderMap, settings: &ExpressWireSettings)
    -> Result<(Vec<u8>, Option<std::sync::Arc<JayessHttpUploads>>), u16> {
    use express_body_util::BodyExt as _;
    use express_hyper::body::Body as _;
    if body.size_hint().lower() > settings.maximum as u64 { return Err(413); }
    let body = ExpressBody::new(body, settings.maximum);
    let mime = headers.get("content-type").and_then(|value| value.to_str().ok()).unwrap_or("");
    if let Some(ingest) = &settings.uploads {
        if mime.split(';').next().is_some_and(|value| value.trim().eq_ignore_ascii_case("multipart/form-data")) {
            let uploads = ingest(body, mime.to_owned(), settings.maximum).await?;
            return Ok((Vec::new(), Some(std::sync::Arc::new(uploads))));
        }
    }
    let body = body.collect().await.map_err(|error| express_body_status(error.as_ref()))?;
    Ok((body.to_bytes().to_vec(), None))
}

fn express_body_status(error: &(dyn std::error::Error + 'static)) -> u16 {
    let mut cause = Some(error);
    while let Some(error) = cause {
        if error.is::<express_body_util::LengthLimitError>() { return 413; }
        cause = error.source();
    }
    400
}
`;
