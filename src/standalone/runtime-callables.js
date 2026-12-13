export function runtime_callables() {
  return `
type NamedCode = fn(Vec<V>) -> V;
type CapturedCode = fn(&[Capture], Vec<V>) -> V;

struct Closure {
    code: CapturedCode,
    captures: Vec<Capture>,
}

struct BoundMethod {
    method: &'static ClassMethod,
    receiver: Capture,
}

#[derive(Clone)]
enum CallableBody {
    Named(NamedCode, &'static str),
    Closure(Rc<Closure>),
    Method(Rc<BoundMethod>),
}

#[derive(Clone)]
pub struct Callable {
    body: CallableBody,
    label: std::borrow::Cow<'static, str>,
    minimum: usize,
    maximum: isize,
}

impl V {
    pub fn named(body: NamedCode, identity: &'static str, label: &'static str, minimum: usize, maximum: isize) -> Self {
        Self::Callable(Callable { body: CallableBody::Named(body, identity), label: label.into(), minimum, maximum })
    }

    pub fn closure(captures: Vec<Capture>, minimum: usize, maximum: isize, code: CapturedCode) -> Self {
        let body = CallableBody::Closure(Rc::new(Closure { code, captures }));
        Self::Callable(Callable { body, label: "arrow function".into(), minimum, maximum }).observed()
    }

    fn bound_method(receiver: V, method: &'static ClassMethod, name: &str) -> Self {
        let body = CallableBody::Method(Rc::new(BoundMethod { method, receiver: Capture::Value(receiver) }));
        let label = match method.key {
            ClassKey::Named(name) => std::borrow::Cow::Borrowed(name),
            ClassKey::Computed(_) => std::borrow::Cow::Owned(name.to_owned()),
        };
        Self::Callable(Callable { body, label, minimum: method.minimum, maximum: method.maximum }).observed()
    }
}

impl Callable {
    fn equal(&self, other: &Self) -> bool {
        match (&self.body, &other.body) {
            (CallableBody::Named(_, left), CallableBody::Named(_, right)) => left == right,
            (CallableBody::Closure(left), CallableBody::Closure(right)) => Rc::ptr_eq(left, right),
            (CallableBody::Method(left), CallableBody::Method(right)) => {
                if matches!(&left.receiver, Capture::Value(V::Class(_))) {
                    std::ptr::eq(left.method, right.method) && equals(&left.receiver.value(), &right.receiver.value())
                } else { Rc::ptr_eq(left, right) }
            }
            _ => false,
        }
    }

    fn invoke_prefix(&self, mut arguments: Vec<V>) -> V {
        if self.maximum >= 0 { arguments.truncate(self.maximum as usize); }
        self.invoke(arguments)
    }

    fn accepts(&self, count: usize) -> bool {
        count >= self.minimum && (self.maximum < 0 || count <= self.maximum as usize)
    }

    fn invoke(&self, arguments: Vec<V>) -> V {
        if !self.accepts(arguments.len()) {
            fault(&format!("Unsupported number of arguments to '{}'", self.label));
        }
        scoped_call(|| match &self.body {
            CallableBody::Named(code, _) => code(arguments),
            CallableBody::Closure(closure) => (closure.code)(&closure.captures, arguments),
            CallableBody::Method(method) => (method.method.body)(method.receiver.value(), arguments),
        })
    }
}

pub fn invoke(callee: V, arguments: Vec<V>) -> V {
    let V::Callable(callable) = callee else { fault("Expected a callable value"); };
    callable.invoke(arguments)
}
`;
}
