import { emitThrow } from "./emit-exceptions.js";

export const asyncTaskRuntime = `
type JayessTaskBody<T> = Box<dyn FnOnce() -> T>;

pub(crate) struct JayessTask<T> {
    body: Option<JayessTaskBody<T>>,
    readiness: Option<JayessTaskReadiness>,
}

impl<T: 'static> JayessTask<T> {
    pub(crate) fn deferred(body: JayessTaskBody<T>) -> Self {
        Self { body: Some(body), readiness: None }
    }

    fn with_readiness(body: JayessTaskBody<T>, readiness: JayessTaskReadiness) -> Self {
        Self { body: Some(body), readiness: Some(readiness) }
    }

    fn selectable_readiness(&self, operation: &str) -> JayessTaskReadiness {
        if self.body.is_none() { ${emitThrow('format!("{operation}: task already consumed")')} }
        self.readiness.clone().unwrap_or_else(|| {
            ${emitThrow('format!("{operation}: expected a ready, timed, or native worker task")')}
        })
    }

    pub(crate) fn take(&mut self) -> Option<JayessTaskBody<T>> {
        let readiness = self.readiness.take();
        let settle = self.body.take()?;
        match readiness {
            Some(JayessTaskReadiness::At { when, dispatch: Some(dispatch) }) => {
                Some(Box::new(move || { dispatch(when); settle() }))
            }
            _ => Some(settle),
        }
    }

    fn take_for_settlement(&mut self) -> Option<JayessTaskBody<T>> {
        self.readiness = None;
        self.body.take()
    }
}
`;
