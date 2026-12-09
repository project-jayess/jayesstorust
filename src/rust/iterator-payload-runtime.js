export const iteratorPayloadRuntime = `
#[derive(Clone)]
pub(crate) enum JayessCompletion {
    Null,
    Number(f64),
    Boolean(bool),
    Text(String),
    Bytes(std::rc::Rc<std::cell::RefCell<Vec<u8>>>),
    Shaped(&'static str, std::rc::Rc<dyn std::any::Any>),
}
`;
