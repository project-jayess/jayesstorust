export function runtime_values() {
  return `
use std::cell::RefCell;
use std::collections::BTreeMap;
use std::rc::Rc;

pub enum V {
    Null,
    Bool(bool),
    Number(f64),
    Text(Rc<str>),
    Bytes(Rc<RefCell<Vec<u8>>>),
    Json(JsonValue),
    Native(NativeValue),
    Array(Rc<RefCell<Vec<V>>>, bool),
    Sequence(Rc<Vec<V>>),
    Record(Rc<Record>),
    Dictionary(Rc<RefCell<BTreeMap<String, V>>>),
    Class(&'static Class),
    Instance(Rc<Instance>),
    Callable(Callable),
    Task(Task),
    Cursor(Cursor),
    Thread(ThreadHandle),
    Channel(Channel),
    Cancellation(JayessControlToken),
}

impl V {
    pub fn text(text: impl AsRef<str>) -> Self {
        Self::Text(Rc::from(text.as_ref()))
    }

    pub fn array(items: Vec<Self>) -> Self {
        Self::Array(Rc::new(RefCell::new(items)), false).observed()
    }

    pub fn resizable(items: Vec<Self>) -> Self {
        Self::Array(Rc::new(RefCell::new(items)), true).observed()
    }

    pub fn sequence(items: Vec<Self>) -> Self {
        Self::Sequence(Rc::new(items)).observed()
    }

}

pub fn scalar(value: &V) -> String {
    match value {
        V::Null => "null".into(),
        V::Bool(value) => value.to_string(),
        V::Number(value) => value.to_string(),
        V::Text(value) => value.to_string(),
        V::Native(value) if value.kind == "markup" => plain_scene_markup(value).expect("scene markup payload").to_owned(),
        _ => fault("Expected a scalar value"),
    }
}

pub fn text(value: &V) -> &str {
    match value {
        V::Text(value) => value,
        V::Native(value) => plain_scene_markup(value).unwrap_or_else(|| fault("Expected a string")),
        _ => fault("Expected a string"),
    }
}

pub fn number(value: &V) -> f64 {
    match value { V::Number(value) => *value, _ => fault("Expected a number") }
}

fn value_kind(value: &V) -> &'static str {
    match value {
        V::Null => "null",
        V::Bool(_) => "boolean",
        V::Number(_) => "number",
        V::Text(_) => "string",
        V::Bytes(_) => "bytes",
        V::Json(_) => "json",
        V::Native(value) => value.kind,
        V::Array(..) => "array",
        V::Sequence(_) => "sequence",
        V::Record(_) | V::Instance(_) => "record",
        V::Dictionary(_) => "dictionary",
        V::Class(_) => "class",
        V::Callable(_) => "function",
        V::Task(_) => "task",
        V::Cursor(cursor) => if cursor.0.asynchronous { "asyncIterator" } else { "iterator" },
        V::Thread(_) => "threadHandle",
        V::Channel(_) => "channel",
        V::Cancellation(_) => "cancellationToken",
    }
}

pub fn truthy(value: &V) -> bool {
    match value {
        V::Null => false,
        V::Bool(value) => *value,
        V::Number(value) => *value != 0.0 && !value.is_nan(),
        V::Text(value) => !value.is_empty(),
        V::Bytes(_) => !borrow_bytes(value).is_empty(),
        V::Json(_) => true,
        V::Native(value) => value.truthy(),
        V::Array(values, _) => !values.borrow().is_empty(),
        V::Sequence(values) => !values.is_empty(),
        V::Record(record) => !record.keys.is_empty(),
        V::Dictionary(values) => !values.borrow().is_empty(),
        V::Instance(value) => value.fields.has_fields(),
        V::Class(_) | V::Callable(_) | V::Task(_) | V::Cursor(_) | V::Thread(_) | V::Channel(_) | V::Cancellation(_) => true,
    }
}

pub fn equals(left: &V, right: &V) -> bool {
    match (left, right) {
        (V::Null, V::Null) => true,
        (V::Bool(a), V::Bool(b)) => a == b,
        (V::Number(a), V::Number(b)) => a == b,
        (V::Text(a), V::Text(b)) => a == b,
        (V::Text(a), V::Native(b)) | (V::Native(b), V::Text(a)) => plain_scene_markup(b) == Some(a.as_ref()),
        (V::Bytes(a), V::Bytes(b)) => Rc::ptr_eq(a, b),
        (V::Json(a), V::Json(b)) => a == b,
        (V::Native(a), V::Native(b)) if a.kind == "markup" => plain_scene_markup(a) == plain_scene_markup(b),
        (V::Native(a), V::Native(b)) => Rc::ptr_eq(&a.payload, &b.payload),
        (V::Array(a, _), V::Array(b, _)) => Rc::ptr_eq(a, b),
        (V::Sequence(a), V::Sequence(b)) => Rc::ptr_eq(a, b),
        (V::Record(a), V::Record(b)) => Rc::ptr_eq(a, b),
        (V::Dictionary(a), V::Dictionary(b)) => Rc::ptr_eq(a, b),
        (V::Instance(a), V::Instance(b)) => Rc::ptr_eq(a, b),
        (V::Class(a), V::Class(b)) => std::ptr::eq(*a, *b),
        (V::Callable(a), V::Callable(b)) => a.equal(b),
        (V::Task(a), V::Task(b)) => a.equal(b),
        (V::Cursor(a), V::Cursor(b)) => a.equal(b),
        (V::Thread(a), V::Thread(b)) => a.equal(b),
        (V::Channel(a), V::Channel(b)) => a.equal(b),
        (V::Cancellation(a), V::Cancellation(b)) => Arc::ptr_eq(a, b),
        _ => false,
    }
}

pub fn binary(op: &str, left: V, right: V) -> V {
    if matches!(op, "===" | "==") { return V::Bool(equals(&left, &right)); }
    if matches!(op, "!==" | "!=") { return V::Bool(!equals(&left, &right)); }
    let (a, b) = (number(&left), number(&right));
    match op {
        "+" => V::Number(a + b),
        "-" => V::Number(a - b),
        "*" => V::Number(a * b),
        "/" => V::Number(a / b),
        "%" => V::Number(a % b),
        "**" => V::Number(a.powf(b)),
        "<" => V::Bool(a < b),
        "<=" => V::Bool(a <= b),
        ">" => V::Bool(a > b),
        ">=" => V::Bool(a >= b),
        _ => fault("Unsupported operator"),
    }
}

pub fn arg(args: &[V], i: usize) -> V {
    args.get(i).cloned().unwrap_or(V::Null)
}

fn index(value: &V) -> Option<usize> {
    let value = number(value);
    (value >= 0.0 && value < usize::MAX as f64 && value.fract() == 0.0)
        .then_some(value as usize)
}

`;
}
