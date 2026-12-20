export const expressPipelineRuntime = `
#[derive(PartialEq)]
enum ExpressFlow { Automatic, Continue, Stop }

type ExpressText = std::rc::Rc<str>;
type ExpressParsedBody = Option<std::rc::Rc<JayessJson>>;

struct ExpressRequestView<'a> {
    base: &'a str,
    url: ExpressText,
    original: &'a str,
    params: &'a [(&'a str, &'a str)],
    parsed: ExpressParsedBody,
    query: &'a ExpressFields,
    locals: ExpressContext,
    session: Option<ExpressSession>,
    uploads: Option<&'a JayessHttpUploads>,
}

trait ExpressConnection<H> {
    fn ended(&self) -> bool;
    fn status(&self) -> u16;
    fn header(&self, name: &str) -> Option<ExpressText>;
    fn set_header(&self, name: &str, value: &str);
    fn add_header(&self, name: &str, value: &str);
    fn reset(&self, status: u16);
    fn finish(&self, status: u16, message: &[u8]);
    fn parse(&self, parser: ExpressBodyParser) -> Result<ExpressParsedBody, String>;
    async fn call(&self, handler: &H, input: ExpressRequestView<'_>, error: Option<&str>) -> Result<ExpressFlow, String>;
}

struct ExpressFailure<'a> {
    status: u16,
    message: String,
    params: Vec<(&'a str, &'a str)>,
}

async fn express_dispatch<H>(layers: &[ExpressLayer<H>], method: &str, target: &str, client: ExpressClient, connection: &impl ExpressConnection<H>) {
    let started = std::time::Instant::now();
    let (path, query) = target.split_once('?').map_or((target, None), |(path, query)| (path, Some(query)));
    let query_fields = express_url_fields(query.unwrap_or(""), true).unwrap_or_default();
    let locals = ExpressContext::default();
    let mut middleware = ExpressMiddlewareState::default();
    let mut parsed = None;
    let mut failure: Option<ExpressFailure<'_>> = None;
    'routing: for found in ExpressMatches::new(layers, method, path) {
        if found.error != failure.is_some() { continue; }
        let remaining = &path[found.offset..];
        let relative = if remaining.is_empty() { "/" } else { remaining };
        let url = query.map_or_else(|| relative.into(), |query| format!("{relative}?{query}").into());
        let mut flow = ExpressFlow::Automatic;
        for action in found.actions {
            let (result, status) = match action {
                ExpressAction::Callback(handler) => {
                    let params = failure.as_ref().map_or(found.params.as_slice(), |error| error.params.as_slice());
                    let input = ExpressRequestView { base: &path[..found.offset], url: std::rc::Rc::clone(&url),
                        original: target, params, parsed: parsed.clone(), query: &query_fields, locals: locals.clone(),
                        session: middleware.session.as_ref().map(|value| value.session.clone()), uploads: client.uploads.as_deref() };
                    let error = failure.as_ref().map(|error| error.message.as_str());
                    (connection.call(handler, input, error).await, 500)
                }
                ExpressAction::Parse(parser) if parsed.is_none() => (connection.parse(*parser).map(|value| {
                    parsed = value;
                    ExpressFlow::Automatic
                }), 400),
                ExpressAction::Parse(_) => (Ok(ExpressFlow::Automatic), 400),
                ExpressAction::Middleware(action) => {
                    middleware.apply(action, &client, method, connection);
                    (Ok(ExpressFlow::Automatic), 500)
                }
            };
            match result {
                Ok(result) => flow = result,
                Err(message) => {
                    connection.reset(status);
                    let params = failure.map_or(found.params, |error| error.params);
                    failure = Some(ExpressFailure { status, message, params });
                    continue 'routing;
                }
            }
            if connection.ended() { break 'routing; }
            if flow == ExpressFlow::Stop { break 'routing; }
        }
        if found.route && flow != ExpressFlow::Continue { break; }
    }
    if !connection.ended() {
        match failure {
            Some(error) if error.status == 400 => connection.finish(400, b"Bad Request"),
            Some(_) => connection.finish(500, b"Internal Server Error"),
            None => connection.finish(404, b"Not Found"),
        }
    }
    middleware.finish(&client, method, path, started, connection);
}
`;
