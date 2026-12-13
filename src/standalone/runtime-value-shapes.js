export function runtime_value_shapes() {
  return `
fn same_field_shapes(fields: &BTreeMap<String, V>, example: &BTreeMap<String, V>) -> bool {
    fields.len() == example.len() && fields.iter().all(|(key, value)|
        example.get(key).is_some_and(|example| same_value_shape(value, example)))
}

fn matches_item_shapes<'a>(values: impl Iterator<Item = &'a V>, example: &[&V]) -> bool {
    values.into_iter().all(|value| example.iter().any(|example| same_value_shape(value, example)))
}

fn same_value_shape(value: &V, example: &V) -> bool {
    match (value, example) {
        (V::Array(value, false), V::Array(example, false)) => {
            let value = value.borrow();
            let example = example.borrow();
            value.len() == example.len() && value.iter().zip(example.iter()).all(|(a, b)| same_value_shape(a, b))
        }
        (V::Record(value), V::Record(example)) => same_field_shapes(&value.borrow(), &example.borrow()),
        (V::Array(value, true), V::Array(example, true)) =>
            matches_item_shapes(value.borrow().iter(), &example.borrow().iter().collect::<Vec<_>>()),
        (V::Sequence(value), V::Sequence(example)) => matches_item_shapes(value.iter(), &example.iter().collect::<Vec<_>>()),
        (V::Dictionary(value), V::Dictionary(example)) =>
            matches_item_shapes(value.borrow().values(), &example.borrow().values().collect::<Vec<_>>()),
        (V::Instance(value), V::Instance(example)) => std::ptr::eq(value.class, example.class),
        (V::Array(..), _) | (_, V::Array(..)) | (V::Record(..) | V::Instance(..), _) | (_, V::Record(..) | V::Instance(..)) => false,
        _ => value_kind(value) == value_kind(example),
    }
}

#[derive(Clone, Copy)]
pub enum ValueShape {
    Example,
    Kind(&'static str),
    Class(&'static str, &'static str),
    Array(&'static [ValueShape]),
    Record(&'static [(&'static str, ValueShape)]),
    Alternatives(&'static [ValueShape]),
}

impl ValueShape {
    fn accepts(&self, value: &V, example: Option<&V>) -> bool {
        match (self, value) {
            (Self::Example, value) => example.is_some_and(|example| same_value_shape(value, example)),
            (Self::Kind(kind), value) => value_kind(value) == *kind,
            (Self::Class("record", class), V::Instance(value)) => value.class.id == *class,
            (Self::Class("class", class), V::Class(value)) => value.id == *class,
            (Self::Array(shapes), V::Array(values, false)) => {
                let values = values.borrow();
                let examples = match example {
                    Some(V::Array(example, false)) => Some(example.borrow()),
                    _ => None,
                };
                values.len() == shapes.len() && shapes.iter().zip(values.iter()).enumerate().all(|(index, (shape, value))| {
                    shape.accepts(value, examples.as_ref().and_then(|items| items.get(index)))
                })
            }
            (Self::Record(shapes), V::Record(record)) => {
                let fields = record.borrow();
                let examples = match example {
                    Some(V::Record(example)) => Some(example.borrow()),
                    _ => None,
                };
                fields.len() == shapes.len() && shapes.iter().all(|(key, shape)| {
                    let example = examples.as_ref().and_then(|fields| fields.get(*key));
                    fields.get(*key).is_some_and(|value| shape.accepts(value, example))
                })
            }
            (Self::Alternatives(shapes), value) => shapes.iter().any(|shape| shape.accepts(value, example)),
            _ => false,
        }
    }
}

fn matches_example(value: &V, example: &V, alternatives: Option<ValueShape>) -> bool {
    same_value_shape(value, example) || alternatives.is_some_and(|shape| shape.accepts(value, Some(example)))
}

pub fn received_value(value: V, example: V, alternatives: Option<ValueShape>) -> V {
    if !matches_example(&value, &example, alternatives) { return V::Null; }
    value.observed()
}
`;
}
