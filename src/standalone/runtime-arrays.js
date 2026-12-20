export function runtime_arrays() {
  return `
fn with_items<R>(value: &V, read: impl FnOnce(&[V]) -> R) -> R {
    match value {
        V::Array(items, _) => read(&items.borrow()),
        V::Sequence(items) => read(items),
        _ => fault("Expected an array or immutable sequence"),
    }
}

fn mutable_array(value: &V) -> &Rc<RefCell<Vec<V>>> {
    match value { V::Array(values, true) => values, _ => fault("Expected a resizable array") }
}

pub fn array_mutable(args: Vec<V>) -> V {
    V::resizable(with_items(&arg(&args, 0), <[V]>::to_vec))
}

pub fn array_snapshot(args: Vec<V>) -> V {
    V::sequence(with_items(&arg(&args, 0), <[V]>::to_vec))
}

pub fn array_isArray(args: Vec<V>) -> V { V::Bool(matches!(&args[0], V::Array(..))) }

pub fn array_slice(args: Vec<V>) -> V {
    let bound = |value: &V| {
        let value = number(value);
        if value.fract() != 0.0 { fault("array.slice: expected a finite whole number"); }
        value.max(0.0) as usize
    };
    let start = bound(&args[1]);
    let end = args.get(2).map_or(usize::MAX, bound);
    V::sequence(with_items(&args[0], |items| items.iter().skip(start)
        .take(end.saturating_sub(start)).cloned().collect()))
}

pub fn array_push(args: Vec<V>) -> V {
    let items = arg(&args, 0);
    let value = arg(&args, 1);
    check_write(&items, &value);
    let mut items = mutable_array(&items).borrow_mut();
    items.push(value);
    V::Number(items.len() as f64)
}

pub fn array_pop(args: Vec<V>) -> V {
    mutable_array(&arg(&args, 0)).borrow_mut().pop().unwrap_or(V::Null)
}

pub fn array_get(args: Vec<V>) -> V {
    let items = arg(&args, 0);
    with_items(&items, |values| index(&arg(&args, 1)).and_then(|i| values.get(i).cloned()))
        .unwrap_or(V::Null)
}

pub fn array_length(args: Vec<V>) -> V {
    V::Number(with_items(&arg(&args, 0), <[V]>::len) as f64)
}

pub fn array_join(args: Vec<V>) -> V {
    let items = arg(&args, 0);
    let separator = if args.len() > 1 { text(&args[1]) } else { "," };
    let joined = with_items(&items, |values| values.iter().map(scalar).collect::<Vec<_>>().join(separator));
    V::text(joined)
}
`;
}
