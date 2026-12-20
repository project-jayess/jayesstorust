export const expressCorsRuntime = `
#[derive(Clone)]
struct ExpressCors {
    origin: String,
    methods: String,
    headers: String,
    credentials: bool,
}

impl ExpressCors {
    fn new(origin: &str, methods: &str, headers: &str, credentials: bool) -> Option<Self> {
        let valid_header = |value: &str| value.bytes().all(|byte| matches!(byte, b' '..=b'~'));
        if origin.is_empty() || origin.contains([',', ' ']) || (origin == "*" && credentials) ||
            ![origin, methods, headers].into_iter().all(valid_header) { return None; }
        Some(Self { origin: origin.to_owned(), methods: methods.to_owned(), headers: headers.to_owned(), credentials })
    }

    fn apply<H>(&self, method: &str, connection: &impl ExpressConnection<H>) {
        if self.origin != "*" { connection.add_header("vary", "Origin"); }
        let Some(origin) = connection.header("origin") else { return; };
        if self.origin != "*" && origin.as_ref() != self.origin { return; }
        connection.set_header("access-control-allow-origin", &self.origin);
        if self.credentials { connection.set_header("access-control-allow-credentials", "true"); }
        if method == "OPTIONS" && connection.header("access-control-request-method").is_some() {
            connection.set_header("access-control-allow-methods", &self.methods);
            connection.set_header("access-control-allow-headers", &self.headers);
            connection.finish(204, b"");
        }
    }
}
`;
