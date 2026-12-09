// A root pull owns the input scope. Continuation iterators share that scope,
// and a delegated pull temporarily creates its own with the forwarded value.
export const iteratorResumeRuntime = `
thread_local! {
    static JAYESS_RESUME_INPUT: std::cell::RefCell<JayessCompletion> =
        const { std::cell::RefCell::new(JayessCompletion::Null) };
}

struct JayessResumeScope(JayessCompletion);

impl Drop for JayessResumeScope {
    fn drop(&mut self) {
        let saved = std::mem::replace(&mut self.0, JayessCompletion::Null);
        JAYESS_RESUME_INPUT.with(|input| input.replace(saved));
    }
}

fn jayess_with_resume_input<T>(value: JayessCompletion, pull: impl FnOnce() -> T) -> T {
    let _scope = JayessResumeScope(JAYESS_RESUME_INPUT.with(|input| input.replace(value)));
    pull()
}

pub(crate) fn jayess_take_resume_input() -> JayessCompletion {
    JAYESS_RESUME_INPUT.with(|input| input.replace(JayessCompletion::Null))
}

pub(crate) fn jayess_delegate_iterator<T>(
    iterator: std::rc::Rc<std::cell::RefCell<JayessIterator<T>>>,
) -> impl Iterator<Item = T> {
    let mut first = true;
    std::iter::from_fn(move || {
        let input = if std::mem::take(&mut first) { JayessCompletion::Null }
            else { jayess_take_resume_input() };
        iterator.borrow_mut().next_with_input(input)
    })
}
`;
