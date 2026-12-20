export const runtimeExpressMiddleware = `
fn express_middleware_options(args: &[V], supported: &[&str]) -> BTreeMap<String, V> {
    let Some(input) = args.first() else { return BTreeMap::new(); };
    let V::Record(fields) = input else { fault("Express middleware options require a fixed object"); };
    let fields = fields.borrow();
    if fields.keys().any(|name| !supported.contains(&name.as_str())) { fault("Unknown Express middleware option"); }
    fields.clone()
}

pub fn express_cors(args: Vec<V>) -> V {
    let options = express_middleware_options(&args, &["origin", "methods", "headers", "credentials"]);
    let cors = ExpressCors::new(options.get("origin").map_or("*", text),
        options.get("methods").map_or("GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS", text),
        options.get("headers").map_or("Content-Type, Authorization", text),
        express_middleware_flag(options.get("credentials")))
        .unwrap_or_else(|| fault("Invalid Express cors options"));
    V::native_value("expressMiddleware", ExpressMiddleware::Cors(cors))
}

fn express_middleware_flag(value: Option<&V>) -> bool {
    match value { None => false, Some(V::Bool(value)) => *value, _ => fault("Expected a boolean middleware option") }
}

#[allow(non_snake_case)]
pub fn express_requestLog(_: Vec<V>) -> V { V::native_value("expressMiddleware", ExpressMiddleware::RequestLog) }

#[allow(non_snake_case)]
pub fn express_rateLimit(args: Vec<V>) -> V {
    let options = express_middleware_options(&args, &["requests", "windowMillis", "maxClients"]);
    let limit = ExpressRateLimit::new(options.get("requests").map_or(60.0, number),
        options.get("windowMillis").map_or(60_000.0, number), options.get("maxClients").map_or(4096.0, number))
        .unwrap_or_else(|| fault("Invalid Express rateLimit options"));
    V::native_value("expressMiddleware", ExpressMiddleware::RateLimit(Rc::new(RefCell::new(limit))))
}
`;

export const runtimeExpressSessions = `
pub fn express_session(args: Vec<V>) -> V {
    let options = express_middleware_options(&args, &["cookieName", "maxAgeSeconds", "maxSessions", "secure"]);
    let sessions = ExpressSessions::new(options.get("cookieName").map_or("jayess.sid", text),
        options.get("maxAgeSeconds").map_or(1800.0, number), options.get("maxSessions").map_or(4096.0, number),
        express_middleware_flag(options.get("secure")), uuid_random_v4)
        .unwrap_or_else(|| fault("Invalid Express session options"));
    V::native_value("expressMiddleware", ExpressMiddleware::Session(Rc::new(RefCell::new(sessions))))
}
`;
