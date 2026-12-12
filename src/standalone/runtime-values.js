export function runtime_values() {
  return `
use std::cell::RefCell;
use std::collections::BTreeMap;
use std::rc::Rc;

#[derive(Clone)]
pub enum V {
    Null,
    Bool(bool),
    Number(f64),
    Text(Rc<str>),
    Json(JsonValue),
    Array(Rc<RefCell<Vec<V>>>, bool),
    Record(Rc<RefCell<BTreeMap<String, V>>>),
}

impl V {
    pub fn text(text: impl AsRef<str>) -> Self {
        Self::Text(Rc::from(text.as_ref()))
    }

    pub fn array(items: Vec<Self>) -> Self {
        Self::Array(Rc::new(RefCell::new(items)), false)
    }

    pub fn resizable(items: Vec<Self>) -> Self {
        Self::Array(Rc::new(RefCell::new(items)), true)
    }

    pub fn record(entries: Vec<(&str, Self)>) -> Self {
        Self::Record(Rc::new(RefCell::new(
            entries.into_iter().map(|(key, value)| (key.to_owned(), value)).collect()
        )))
    }
}

pub fn fault(message: &str) -> ! {
    std::panic::resume_unwind(Box::new(message.to_owned()))
}

pub fn raise(value: V) -> ! {
    fault(&scalar(&value))
}

pub fn scalar(value: &V) -> String {
    match value {
        V::Null => "null".into(),
        V::Bool(value) => value.to_string(),
        V::Number(value) => value.to_string(),
        V::Text(value) => value.to_string(),
        _ => fault("Expected a scalar value"),
    }
}

pub fn text(value: &V) -> &str {
    match value { V::Text(value) => value, _ => fault("Expected a string") }
}

pub fn number(value: &V) -> f64 {
    match value { V::Number(value) => *value, _ => fault("Expected a number") }
}

pub fn truthy(value: &V) -> bool {
    match value {
        V::Null => false,
        V::Bool(value) => *value,
        V::Number(value) => *value != 0.0 && !value.is_nan(),
        V::Text(value) => !value.is_empty(),
        V::Json(_) => true,
        V::Array(values, _) => !values.borrow().is_empty(),
        V::Record(values) => !values.borrow().is_empty(),
    }
}

fn equals(left: &V, right: &V) -> bool {
    match (left, right) {
        (V::Null, V::Null) => true,
        (V::Bool(a), V::Bool(b)) => a == b,
        (V::Number(a), V::Number(b)) => a == b,
        (V::Text(a), V::Text(b)) => a == b,
        (V::Json(a), V::Json(b)) => a == b,
        (V::Array(a, _), V::Array(b, _)) => Rc::ptr_eq(a, b),
        (V::Record(a), V::Record(b)) => Rc::ptr_eq(a, b),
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

fn as_array(value: &V) -> &Rc<RefCell<Vec<V>>> {
    match value { V::Array(values, _) => values, _ => fault("Expected an array") }
}

fn mutable_array(value: &V) -> &Rc<RefCell<Vec<V>>> {
    match value { V::Array(values, true) => values, _ => fault("Expected a resizable array") }
}
`;
}
