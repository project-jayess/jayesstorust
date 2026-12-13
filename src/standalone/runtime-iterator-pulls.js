export function runtime_iterator_pulls() {
  return `
struct ActivePull<'a>(&'a Cell<bool>);

impl Drop for ActivePull<'_> {
    fn drop(&mut self) { self.0.set(false); }
}

impl Cursor {
    fn pull_guard(&self) -> ActivePull<'_> {
        if self.0.pulling.replace(true) { fault("Iterator already has an active pull"); }
        ActivePull(&self.0.pulling)
    }

    fn pull_sync(&self, input: V) -> Option<V> {
        if self.0.asynchronous { fault("Async iteration requires an awaited pull"); }
        let _pull = self.pull_guard();
        let mut context = Context::from_waker(Waker::noop());
        match self.advance(&mut context, input) {
            Poll::Ready(item) => item,
            Poll::Pending => unreachable!("Synchronous generator waited without yielding"),
        }
    }

    async fn pull(&self, input: V) -> Option<V> {
        let _pull = self.pull_guard();
        let mut input = Some(input);
        std::future::poll_fn(|context| {
            self.advance(context, input.take().unwrap_or(V::Null))
        }).await
    }
}

pub enum Iteration {
    Cursor(Cursor),
    Values(Box<dyn Iterator<Item = V>>),
}

impl Iteration {
    pub async fn pull(&mut self, input: V) -> Option<V> {
        match self {
            Self::Cursor(cursor) => cursor.pull(input).await,
            Self::Values(values) => values.next(),
        }
    }
}

pub fn iteration(value: V, asynchronous: bool) -> Iteration {
    observe_value(&value);
    match value {
        V::Cursor(cursor) => {
            if !asynchronous && cursor.0.asynchronous { fault("Async iteration requires an awaited pull"); }
            Iteration::Cursor(cursor)
        }
        _ => Iteration::Values(iterate(value)),
    }
}

pub fn async_iteration(value: V) -> Iteration {
    if !matches!(&value, V::Cursor(cursor) if cursor.0.asynchronous) {
        fault("For-await-of requires an async iterator");
    }
    iteration(value, true)
}

pub async fn yield_from(port: &GeneratorPort, value: V, asynchronous: bool) -> V {
    let mut iterable = iteration(value, asynchronous);
    let mut input = V::Null;
    while let Some(item) = iterable.pull(input).await {
        input = yield_item(port, item, true).await;
    }
    match iterable {
        Iteration::Cursor(cursor) => cursor.completion().unwrap_or(V::Null),
        Iteration::Values(_) => V::Null,
    }
}

fn cursor(value: &V) -> &Cursor {
    let V::Cursor(cursor) = value else { fault("Expected an iterator handle"); };
    cursor
}

fn iteration_result(value: Option<V>) -> V {
    V::record(vec![("done", V::Bool(value.is_none())), ("value", value.unwrap_or(V::Null))])
}

pub fn iterator_next(args: Vec<V>) -> V {
    let iterator = cursor(&args[0]);
    if iterator.0.asynchronous {
        captured_task(args, |args| async move {
            iteration_result(cursor(&args[0]).pull(arg(&args, 1)).await)
        })
    } else {
        iteration_result(iterator.pull_sync(arg(&args, 1)))
    }
}

pub fn iterator_completion(args: Vec<V>) -> V {
    iterator_completion_shaped(args, None)
}

pub fn iterator_completion_shaped(args: Vec<V>, alternatives: Option<ValueShape>) -> V {
    let iterator = cursor(&args[0]);
    if iterator.0.asynchronous && args.len() > 1 { fault("Async iterator completion has a fixed result type"); }
    let completion = iterator.completion();
    let done = completion.is_some();
    let value = completion.filter(|value| match args.get(1) {
        Some(example) => matches_example(value, example, alternatives),
        _ if iterator.0.asynchronous => true,
        _ => matches!(value, V::Null | V::Bool(_) | V::Number(_) | V::Text(_) | V::Bytes(_)),
    }).unwrap_or(V::Null);
    V::record(vec![("done", V::Bool(done)), ("value", value)])
}
`;
}
