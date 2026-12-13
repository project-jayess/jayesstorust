export function runtime_iter() {
  return `
fn sync_cursor(value: &V) -> &Cursor {
    let iterator = cursor(value);
    if iterator.0.asynchronous { fault("Iterator helper requires a synchronous iterator"); }
    iterator
}

fn sync_items(value: V) -> Box<dyn Iterator<Item = V>> {
    sync_cursor(&value);
    iterate(value)
}

pub fn iter_range(args: Vec<V>) -> V {
    let mut value = number(&args[0]);
    let end = number(&args[1]);
    let step = number(&args[2]);
    if ![value, end, step].into_iter().all(f64::is_finite) || step == 0.0 {
        fault("iter.range: expected finite bounds and a finite nonzero step");
    }
    generator(vec![], false, move |port| async move {
        while if step > 0.0 { value < end } else { value > end } {
            yield_item(&port, V::Number(value), false).await;
            let next = value + step;
            if next == value { fault("iter.range: step cannot advance the range"); }
            value = next;
        }
        V::Null
    })
}

pub fn iter_next(args: Vec<V>) -> V {
    sync_cursor(&args[0]).pull_sync(V::Null).unwrap_or(V::Null)
}

pub fn iter_toArray(args: Vec<V>) -> V {
    V::sequence(sync_items(arg(&args, 0)).collect())
}

pub fn iter_take(args: Vec<V>) -> V {
    let count = index(&args[1]).unwrap_or_else(|| fault("iter.take: expected a nonnegative whole count in range"));
    V::sequence(sync_items(arg(&args, 0)).take(count).collect())
}

pub fn iter_chain(args: Vec<V>) -> V {
    for value in &args { sync_cursor(value); }
    let captures = args.iter().cloned().map(Capture::Value).collect();
    generator(captures, false, move |port| async move {
        for value in args { yield_from(&port, value, false).await; }
        V::Null
    })
}
`;
}
