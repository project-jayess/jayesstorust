export function runtimeEventShape() {
  return `
enum EventShape {
    Kind(&'static str),
    Instance(&'static Class),
    Tuple(Vec<EventShape>),
    Record(BTreeMap<String, EventShape>),
    Items(&'static str, Vec<EventShape>),
}

impl EventShape {
    fn snapshot(example: &V) -> Self {
        match example {
            V::Instance(value) => Self::Instance(value.class),
            V::Array(items, false) => Self::Tuple(items.borrow().iter().map(Self::snapshot).collect()),
            V::Array(items, true) => Self::Items("array", items.borrow().iter().map(Self::snapshot).collect()),
            V::Sequence(items) => Self::Items("sequence", items.iter().map(Self::snapshot).collect()),
            V::Dictionary(fields) => Self::Items("dictionary", fields.borrow().values().map(Self::snapshot).collect()),
            V::Record(fields) => Self::Record(fields.borrow().iter().map(|(key, value)|
                (key.clone(), Self::snapshot(value))).collect()),
            value => Self::Kind(value_kind(value)),
        }
    }

    fn accepts(&self, value: &V) -> bool {
        fn entries<'a>(options: &[EventShape], values: impl Iterator<Item = &'a V>) -> bool {
            values.into_iter().all(|value| options.iter().any(|shape| shape.accepts(value)))
        }

        match (self, value) {
            (Self::Kind(kind), value) => *kind == value_kind(value),
            (Self::Instance(class), V::Instance(value)) => std::ptr::eq(*class, value.class),
            (Self::Tuple(shapes), V::Array(items, false)) => {
                let items = items.borrow();
                shapes.len() == items.len() && shapes.iter().zip(items.iter()).all(|(shape, value)| shape.accepts(value))
            }
            (Self::Record(shapes), V::Record(fields)) => {
                let fields = fields.borrow();
                shapes.len() == fields.len() && shapes.iter().all(|(key, shape)|
                    fields.get(key).is_some_and(|value| shape.accepts(value)))
            }
            (Self::Items("array", options), V::Array(items, true)) => entries(options, items.borrow().iter()),
            (Self::Items("sequence", options), V::Sequence(items)) => entries(options, items.iter()),
            (Self::Items("dictionary", options), V::Dictionary(fields)) => entries(options, fields.borrow().values()),
            _ => false,
        }
    }
}
`;
}
