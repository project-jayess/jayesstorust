export function runtime_array_callbacks() {
  return `
fn callback_for(value: V, available: usize) -> Callable {
    let V::Callable(callable) = value else { fault("Expected an array callback"); };
    if callable.minimum > available { fault("Array callback requires more arguments than the operation provides"); }
    callable
}

fn item_results(args: &[V]) -> impl Iterator<Item = (V, V)> {
    let source = arg(args, 0);
    let callback = callback_for(arg(args, 1), 3);
    let entries = with_items(&source, <[V]>::to_vec);
    entries.into_iter().enumerate().map(move |(index, item)| {
        let result = callback.invoke_prefix(vec![item.clone(), V::Number(index as f64), source.clone()]);
        (item, result)
    })
}

pub fn array_map(args: Vec<V>) -> V {
    V::sequence(item_results(&args).map(|(_, result)| result).collect())
}

pub fn array_filter(args: Vec<V>) -> V {
    V::sequence(item_results(&args).filter_map(|(item, result)| truthy(&result).then_some(item)).collect())
}

pub fn array_reduce(args: Vec<V>) -> V {
    let source = arg(&args, 0);
    let callback = callback_for(arg(&args, 1), 4);
    let entries = with_items(&source, <[V]>::to_vec);
    let mut accumulator = arg(&args, 2);
    let kind = std::mem::discriminant(&accumulator);
    for (index, item) in entries.into_iter().enumerate() {
        accumulator = callback.invoke_prefix(vec![accumulator, item, V::Number(index as f64), source.clone()]);
        if std::mem::discriminant(&accumulator) != kind { fault("Array reduce callback changed the accumulator kind"); }
    }
    accumulator
}

pub fn array_find(args: Vec<V>) -> V {
    item_results(&args).find_map(|(item, result)| truthy(&result).then_some(item)).unwrap_or(V::Null)
}

pub fn array_findIndex(args: Vec<V>) -> V {
    V::Number(item_results(&args).position(|(_, result)| truthy(&result)).map_or(-1.0, |i| i as f64))
}

pub fn array_some(args: Vec<V>) -> V {
    V::Bool(item_results(&args).any(|(_, result)| truthy(&result)))
}

pub fn array_every(args: Vec<V>) -> V {
    V::Bool(item_results(&args).all(|(_, result)| truthy(&result)))
}
`;
}
