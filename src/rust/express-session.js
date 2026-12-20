export const expressSessionRuntime = `
#[derive(Clone, Copy, PartialEq)]
enum ExpressSessionChange { Keep, Rotate, Remove }

#[derive(Clone)]
struct ExpressSession {
    values: ExpressContext,
    change: std::rc::Rc<std::cell::Cell<ExpressSessionChange>>,
}

impl ExpressSession {
    fn rotate(&self) { self.change.set(ExpressSessionChange::Rotate); }

    fn destroy(&self) {
        self.values.borrow_mut().clear();
        self.change.set(ExpressSessionChange::Remove);
    }
}

struct ExpressSessions {
    name: String,
    ttl: std::time::Duration,
    maximum: usize,
    secure: bool,
    issue_id: fn() -> String,
    values: std::collections::HashMap<String, (std::time::Instant, ExpressContext)>,
}

impl ExpressSessions {
    fn new(name: &str, ttl: f64, maximum: f64, secure: bool, issue_id: fn() -> String) -> Option<Self> {
        if name.is_empty() || !name.bytes().all(|byte| byte.is_ascii_alphanumeric() || b"-_.".contains(&byte)) { return None; }
        Some(Self { name: name.to_owned(), ttl: std::time::Duration::from_secs(express_positive(ttl)?.into()),
            maximum: express_positive(maximum)? as usize, secure, issue_id, values: Default::default() })
    }

    fn lookup(&mut self, cookie: &str) -> Option<(String, ExpressContext)> {
        let mut matches = cookie.split(';').filter_map(|part| part.trim().split_once('='))
            .filter(|(name, _)| *name == self.name);
        let (_, id) = matches.next()?;
        if id.len() != 36 || matches.next().is_some() { return None; }
        let (expires, values) = self.values.get(id)?;
        if *expires <= std::time::Instant::now() { self.values.remove(id); return None; }
        Some((id.to_owned(), values.clone()))
    }

    fn insert(&mut self, values: ExpressContext) -> String {
        let now = std::time::Instant::now();
        if self.values.len() >= self.maximum {
            self.values.retain(|_, (expires, _)| *expires > now);
            if self.values.len() >= self.maximum {
                let oldest = self.values.iter().min_by_key(|(_, (expires, _))| *expires).map(|(key, _)| key.clone());
                if let Some(key) = oldest { self.values.remove(&key); }
            }
        }
        let id = (self.issue_id)();
        self.values.insert(id.clone(), (now + self.ttl, values));
        id
    }
}

struct ExpressSessionRequest {
    manager: std::rc::Rc<std::cell::RefCell<ExpressSessions>>,
    old_id: Option<String>,
    session: ExpressSession,
}

impl ExpressSessionRequest {
    fn open<H>(manager: &std::rc::Rc<std::cell::RefCell<ExpressSessions>>, connection: &impl ExpressConnection<H>) -> Self {
        let found = connection.header("cookie").and_then(|cookie| manager.borrow_mut().lookup(&cookie));
        let (old_id, values) = found.map_or_else(|| (None, ExpressContext::default()), |(id, values)| (Some(id), values));
        let session = ExpressSession { values, change: std::rc::Rc::new(std::cell::Cell::new(ExpressSessionChange::Keep)) };
        Self { manager: manager.clone(), old_id, session }
    }

    fn finish<H>(self, secure: bool, connection: &impl ExpressConnection<H>) {
        connection.set_header("cache-control", "private, no-store");
        let mut manager = self.manager.borrow_mut();
        let change = self.session.change.get();
        if change == ExpressSessionChange::Keep && (self.old_id.is_some() || self.session.values.borrow().is_empty()) { return; }
        if let Some(old) = self.old_id { manager.values.remove(&old); }
        let (id, ttl) = if change == ExpressSessionChange::Remove { (String::new(), 0) } else {
            let values = if change == ExpressSessionChange::Rotate {
                std::rc::Rc::new(std::cell::RefCell::new(self.session.values.borrow().clone()))
            } else { self.session.values };
            (manager.insert(values), manager.ttl.as_secs())
        };
        let secure = if secure || manager.secure { "; Secure" } else { "" };
        let cookie = format!("{}={id}; Path=/; Max-Age={ttl}; HttpOnly; SameSite=Lax{secure}", manager.name);
        connection.add_header("set-cookie", &cookie);
    }
}
`;
