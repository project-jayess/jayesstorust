import { iteratorReturnStorage } from "./iterator-return-storage.js";

export const iteratorRuntime = `
pub(crate) struct JayessIterator<T> {
    pub(crate) cursor: Box<dyn Iterator<Item = T>>,
    pub(crate) completion: std::rc::Rc<std::cell::RefCell<JayessCompletion>>,
    pub(crate) done: bool,
    pub(crate) owns_resume_scope: bool,
}

impl<T> JayessIterator<T> {
    pub(crate) fn next_with_input(&mut self, value: JayessCompletion) -> Option<T> {
        jayess_with_resume_input(value, || self.pull())
    }

    fn pull(&mut self) -> Option<T> {
        let item = self.cursor.next();
        self.done = item.is_none();
        item
    }
}

impl<T> Iterator for JayessIterator<T> {
    type Item = T;
    fn next(&mut self) -> Option<T> {
        if self.owns_resume_scope { self.next_with_input(JayessCompletion::Null) }
        else { self.pull() }
    }
}

${iteratorReturnStorage}
`;
