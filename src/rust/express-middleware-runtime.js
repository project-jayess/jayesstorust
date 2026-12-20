export const expressMiddlewareRuntime = `
#[derive(Clone)]
enum ExpressMiddleware {
    Cors(ExpressCors),
    RequestLog,
    RateLimit(std::rc::Rc<std::cell::RefCell<ExpressRateLimit>>),
    Session(std::rc::Rc<std::cell::RefCell<ExpressSessions>>),
}

#[derive(Default)]
struct ExpressMiddlewareState {
    log: bool,
    session: Option<ExpressSessionRequest>,
}

impl ExpressMiddlewareState {
    fn apply<H>(&mut self, middleware: &ExpressMiddleware, client: &ExpressClient, method: &str,
        connection: &impl ExpressConnection<H>) {
        match middleware {
            ExpressMiddleware::Cors(cors) => cors.apply(method, connection),
            ExpressMiddleware::RequestLog => self.log = true,
            ExpressMiddleware::RateLimit(limit) => limit.borrow_mut().apply(client.ip, connection),
            ExpressMiddleware::Session(manager) if self.session.is_none() => {
                self.session = Some(ExpressSessionRequest::open(manager, connection));
            }
            ExpressMiddleware::Session(_) => {}
        }
    }

    fn finish<H>(self, client: &ExpressClient, method: &str, path: &str, started: std::time::Instant,
        connection: &impl ExpressConnection<H>) {
        if let Some(session) = self.session { session.finish(client.secure, connection); }
        if self.log { eprintln!("{} {:?} {} {}ms", method, path, connection.status(), started.elapsed().as_millis()); }
    }
}

fn express_keep_error_header(name: &str) -> bool {
    name == "vary" || name.starts_with("access-control-")
}
`;
