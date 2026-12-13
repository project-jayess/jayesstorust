export function runtime_iter_callbacks() {
  return `
fn iter_callback(value: &V, arity: usize) -> &Callable {
    let V::Callable(callable) = value else { fault("Iterator helper requires a callback"); };
    if !callable.accepts(arity) { fault("Iterator callback has the wrong number of parameters"); }
    callable
}

fn invoke_iter_callback(callback: &Callable, args: Vec<V>) -> V {
    let result = callback.invoke(args);
    if matches!(result, V::Task(_)) { fault("Iterator callback must be synchronous"); }
    result
}

fn iter_results(args: &[V]) -> impl Iterator<Item = (V, V)> + '_ {
    let callback = iter_callback(&args[1], 1);
    sync_items(arg(args, 0)).map(move |item| {
        let result = invoke_iter_callback(callback, vec![item.clone()]);
        (item, result)
    })
}

pub fn iter_map(args: Vec<V>) -> V {
    V::sequence(iter_results(&args).map(|(_, result)| result).collect())
}

pub fn iter_filter(args: Vec<V>) -> V {
    V::sequence(iter_results(&args).filter_map(|(item, result)| truthy(&result).then_some(item)).collect())
}

pub fn iter_forEach(args: Vec<V>) -> V {
    iter_results(&args).for_each(drop);
    V::Null
}

pub fn iter_reduce(args: Vec<V>) -> V {
    let callback = iter_callback(&args[1], 2);
    let initial = &args[2];
    sync_items(arg(&args, 0)).fold(initial.clone(), |accumulator, item| {
        let result = invoke_iter_callback(callback, vec![accumulator, item]);
        if !same_value_shape(&result, initial) { fault("Iterator reduce callback changed the accumulator shape"); }
        result
    })
}

pub fn iter_some(args: Vec<V>) -> V {
    V::Bool(iter_results(&args).any(|(_, result)| truthy(&result)))
}

pub fn iter_every(args: Vec<V>) -> V {
    V::Bool(iter_results(&args).all(|(_, result)| truthy(&result)))
}

pub fn iter_find(args: Vec<V>) -> V {
    iter_results(&args).find_map(|(item, result)| truthy(&result).then_some(item)).unwrap_or(V::Null)
}
`;
}
