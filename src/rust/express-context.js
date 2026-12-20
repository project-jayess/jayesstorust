export const expressContextRuntime = `
type ExpressContext = std::rc::Rc<std::cell::RefCell<std::collections::BTreeMap<String, JsonValue>>>;

struct ExpressClient {
    ip: Option<std::net::IpAddr>,
    secure: bool,
    uploads: Option<std::sync::Arc<JayessHttpUploads>>,
}
`;
