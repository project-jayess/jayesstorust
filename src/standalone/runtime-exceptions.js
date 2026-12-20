export function runtime_exceptions() {
  return `
type Payload = Box<dyn std::any::Any + Send>;

pub enum Flow {
    Next,
    Return(V),
    Break(usize),
    Continue(usize),
}

pub fn protect(body: impl FnOnce() -> Flow) -> Result<Flow, Payload> {
    std::panic::catch_unwind(std::panic::AssertUnwindSafe(body))
}

pub fn caught(payload: Payload) -> Result<V, Payload> {
    payload.downcast::<JayessLocalThrow>().map(jayess_take_local::<V>)
}

pub fn fault(message: &str) -> ! {
    raise(V::text(message))
}

pub fn raise(value: V) -> ! {
    jayess_raise_local(value)
}

fn describe_value(value: V) -> String {
    match value {
        V::Array(..) => "array".into(),
        V::Sequence(..) => "sequence".into(),
        V::Record(..) | V::Dictionary(..) | V::Instance(..) => "object".into(),
        V::Class(..) => "class".into(),
        V::Bytes(..) => "bytes".into(),
        V::Callable(..) => "function".into(),
        V::Task(..) => "task".into(),
        V::Cursor(..) => "iterator".into(),
        V::Thread(..) => "thread handle".into(),
        V::Channel(..) => "channel".into(),
        V::Cancellation(..) => "cancellation token".into(),
        V::Json(..) => "JSON value".into(),
        V::Native(value) => value.kind.into(),
        _ => scalar(&value),
    }
}

pub fn describe_panic(payload: Payload) -> String {
    match caught(payload) {
        Ok(value) => describe_value(value),
        Err(payload) => payload.downcast_ref::<String>().cloned()
            .or_else(|| payload.downcast_ref::<&str>().map(|text| (*text).to_owned()))
            .unwrap_or_else(|| "native export panicked".into()),
    }
}

pub fn report_unhandled(payload: Payload) -> i32 {
    let value = match caught(payload) {
        Ok(value) => value,
        Err(payload) => std::panic::resume_unwind(payload),
    };
    eprintln!("{}", describe_value(value));
    1
}

pub fn unhandled(payload: Payload) -> ! {
    std::process::exit(report_unhandled(payload));
}
`;
}
