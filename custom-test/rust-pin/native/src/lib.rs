use std::{pin::Pin, rc::Rc, sync::Arc};

pub fn updated(input: &Pin<Box<(String, i16)>>) -> Pin<Rc<(String, i16)>> {
    let value = input.as_ref().get_ref();
    Rc::pin((value.0.clone(), value.1 + 23))
}

pub fn buffers(input: Pin<Arc<Vec<u8>>>) -> Pin<Arc<Vec<u8>>> {
    input
}
