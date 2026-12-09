import { emitThrow } from "./exception-payload.js";

// Only a published item opens a slot for input. Resuming a cancelled pull
// partway through another await leaves the input already delivered in effect.
export const asyncIteratorPull = `
// A pull holds the producer while it is suspended and gives it back if
// the consuming task is dropped before the next value is observed.
struct JayessAsyncPull<T, R> {
    iterator: JayessAsyncCursor<T, R>,
    body: Option<JayessFuture<'static, R>>,
}

impl<T, R> JayessAsyncPull<T, R> {
    fn start(iterator: JayessAsyncCursor<T, R>, input: JayessCompletion) -> Option<Self> {
        use JayessAsyncIteratorState::*;
        let mut handle = iterator.borrow_mut();
        let body = match std::mem::replace(&mut handle.state, Pulling) {
            Ready(body) => body,
            Pulling => { ${emitThrow('"iterator.next: an async pull is already active"')} }
            Done => {
                handle.state = Done;
                return None;
            }
        };
        if std::mem::take(&mut handle.accepts_input) {
            handle.slot.borrow_mut().input = input;
        }
        drop(handle);
        Some(Self { iterator, body: Some(body) })
    }

    fn poll(&mut self, context: &mut std::task::Context<'_>) -> std::task::Poll<Option<T>> {
        use std::task::Poll;
        let body = self.body.as_mut().expect("Jayess async pull has a producer");
        match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| body.as_mut().poll(context))) {
            Ok(Poll::Pending) => {
                let mut iterator = self.iterator.borrow_mut();
                let item = iterator.slot.borrow_mut().item.take();
                if item.is_some() {
                    iterator.accepts_input = true;
                    Poll::Ready(item)
                } else {
                    Poll::Pending
                }
            }
            Ok(Poll::Ready(value)) => {
                self.finish(Some(value));
                Poll::Ready(None)
            }
            Err(payload) => {
                self.finish(None);
                std::panic::resume_unwind(payload)
            }
        }
    }

    fn finish(&mut self, completion: Option<R>) {
        let mut iterator = self.iterator.borrow_mut();
        iterator.state = JayessAsyncIteratorState::Done;
        iterator.completion = completion;
        drop(iterator);
        drop(self.body.take());
    }
}

impl<T, R> Drop for JayessAsyncPull<T, R> {
    fn drop(&mut self) {
        if let Some(body) = self.body.take() {
            self.iterator.borrow_mut().state = JayessAsyncIteratorState::Ready(body);
        }
    }
}

pub(crate) async fn jayess_async_iterator_pull<T, R>(iterator: JayessAsyncCursor<T, R>) -> Option<T> {
    jayess_async_iterator_pull_with(iterator, JayessCompletion::Null).await
}

pub(crate) async fn jayess_async_iterator_pull_with<T, R>(
    iterator: JayessAsyncCursor<T, R>, input: JayessCompletion,
) -> Option<T> {
    let mut pull = JayessAsyncPull::start(iterator, input)?;
    std::future::poll_fn(|context| pull.poll(context)).await
}
`;
