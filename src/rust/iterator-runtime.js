import { iteratorReturnStorage } from "./iterator-return-storage.js";

export const iteratorRuntime = `
#[derive(Clone)]
pub(crate) enum JayessCompletion {
    Null,
    Number(f64),
    Boolean(bool),
    Text(String),
    Bytes(std::rc::Rc<std::cell::RefCell<Vec<u8>>>),
    Shaped(&'static str, std::rc::Rc<dyn std::any::Any>),
}

pub(crate) struct JayessIterator<T> {
    pub(crate) cursor: Box<dyn Iterator<Item = T>>,
    pub(crate) completion: std::rc::Rc<std::cell::RefCell<JayessCompletion>>,
    pub(crate) done: bool,
}

impl<T> Iterator for JayessIterator<T> {
    type Item = T;
    fn next(&mut self) -> Option<T> {
        let item = self.cursor.next();
        self.done = item.is_none();
        item
    }
}

${iteratorReturnStorage}
`;
