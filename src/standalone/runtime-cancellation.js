export function runtime_cancellation() {
  return `
fn cancellation_token<'a>(value: &'a V, operation: &str) -> &'a JayessControlToken {
    let V::Cancellation(token) = value else { fault(&format!("{operation}: expected a cancellation token")); };
    token
}

pub fn async_createCancellationToken(_args: Vec<V>) -> V {
    V::Cancellation(Arc::new(JayessCancellation::default()))
}

pub fn async_cancel(args: Vec<V>) -> V {
    let token = cancellation_token(&args[0], "cancel");
    token.set(args.get(1).map_or("cancelled", text).to_owned());
    V::Null
}

pub fn async_isCancelled(args: Vec<V>) -> V {
    V::Bool(cancellation_token(&args[0], "isCancelled").get().is_some())
}

pub fn async_isCancellationToken(args: Vec<V>) -> V {
    V::Bool(matches!(&args[0], V::Cancellation(_)))
}

pub fn async_cancellationReason(args: Vec<V>) -> V {
    cancellation_token(&args[0], "cancellationReason").get().map_or(V::Null, V::text)
}

pub fn async_whenCancelled(args: Vec<V>) -> V {
    let token = cancellation_token(&args[0], "whenCancelled").clone();
    V::task(vec![], async move {
        std::future::poll_fn(|_| {
            if let Some(reason) = token.get() { return Poll::Ready(V::text(reason)); }
            suspend_task(None, Some(&token));
            Poll::Pending
        }).await
    })
}
`;
}
