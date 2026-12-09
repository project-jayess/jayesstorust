export const usesAsyncIteratorRuntime = (source) =>
  source.includes("crate::JayessAsyncIterator<") || source.includes("crate::jayess_async_iterator");

export const asyncIteratorRuntime = `
type JayessYieldSlot<T> = std::rc::Rc<std::cell::RefCell<JayessYieldExchange<T>>>;
type JayessAsyncCursor<T, R> = std::rc::Rc<std::cell::RefCell<JayessAsyncIterator<T, R>>>;

struct JayessYieldExchange<T> {
    item: Option<T>,
    input: JayessCompletion,
}

enum JayessAsyncIteratorState<R> {
    Ready(JayessFuture<'static, R>),
    Pulling,
    Done,
}

pub(crate) struct JayessAsyncIterator<T, R> {
    state: JayessAsyncIteratorState<R>,
    slot: JayessYieldSlot<T>,
    completion: Option<R>,
    accepts_input: bool,
}

pub(crate) fn jayess_async_iterator<T, R, F>(
    create: impl FnOnce(JayessYieldSlot<T>) -> F,
) -> JayessAsyncCursor<T, R>
where F: std::future::Future<Output = R> + 'static {
    let slot = std::rc::Rc::new(std::cell::RefCell::new(JayessYieldExchange {
        item: None, input: JayessCompletion::Null,
    }));
    let state = JayessAsyncIteratorState::Ready(Box::pin(create(slot.clone())));
    std::rc::Rc::new(std::cell::RefCell::new(JayessAsyncIterator {
        state, slot, completion: None, accepts_input: false,
    }))
}

pub(crate) async fn jayess_async_yield<T>(slot: &JayessYieldSlot<T>, value: T) -> JayessCompletion {
    slot.borrow_mut().item = Some(value);
    let mut yielded = false;
    std::future::poll_fn(|_| {
        if std::mem::replace(&mut yielded, true) {
            std::task::Poll::Ready(())
        } else {
            std::task::Poll::Pending
        }
    }).await;
    std::mem::replace(&mut slot.borrow_mut().input, JayessCompletion::Null)
}

pub(crate) fn jayess_async_iterator_completion<T, R: Clone>(
    iterator: &JayessAsyncCursor<T, R>,
) -> (bool, Option<R>) {
    let iterator = iterator.borrow();
    (matches!(iterator.state, JayessAsyncIteratorState::Done), iterator.completion.clone())
}
`;
