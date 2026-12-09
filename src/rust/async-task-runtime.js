import { emitThrow } from "./emit-exceptions.js";

export const asyncTaskRuntime = `
type JayessTaskBody<T> = Box<dyn FnOnce() -> T>;
type JayessFuture<'a, T> = std::pin::Pin<Box<dyn std::future::Future<Output = T> + 'a>>;

enum JayessTaskWork<T> {
    Blocking(JayessTaskBody<T>),
    Local(JayessFuture<'static, T>, fn(JayessFuture<'static, T>) -> T),
}

impl<T: 'static> JayessTaskWork<T> {
    fn into_body(self) -> JayessTaskBody<T> {
        match self {
            Self::Blocking(body) => body,
            Self::Local(future, run) => Box::new(move || run(future)),
        }
    }
}

pub(crate) struct JayessTask<T> {
    work: Option<JayessTaskWork<T>>,
    readiness: Option<JayessTaskReadiness>,
}

impl<T: 'static> JayessTask<T> {
    pub(crate) fn deferred(body: JayessTaskBody<T>) -> Self {
        Self { work: Some(JayessTaskWork::Blocking(body)), readiness: None }
    }

    fn with_readiness(body: JayessTaskBody<T>, readiness: JayessTaskReadiness) -> Self {
        Self { work: Some(JayessTaskWork::Blocking(body)), readiness: Some(readiness) }
    }

    fn check_selectable(&self, operation: &str) {
        let Some(work) = &self.work else {
            ${emitThrow('format!("{operation}: task already consumed")')}
        };
        if self.readiness.is_none() && matches!(work, JayessTaskWork::Blocking(_)) {
            ${emitThrow('format!("{operation}: expected a local, ready, timed, or native worker task")')}
        }
    }

    fn take_selectable(&mut self) -> (JayessTaskWork<T>, Option<JayessTaskReadiness>) {
        (self.work.take().expect("validated selectable task"), self.readiness.take())
    }

    pub(crate) fn take(&mut self) -> Option<JayessTaskBody<T>> {
        let readiness = self.readiness.take();
        let settle = self.work.take()?.into_body();
        match readiness {
            Some(JayessTaskReadiness::At { when, dispatch: Some(dispatch) }) => {
                Some(Box::new(move || { dispatch(when); settle() }))
            }
            _ => Some(settle),
        }
    }
}
`;
