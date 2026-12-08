use std::{rc::Rc, sync::Arc};

pub fn pointer_labels(text: &str) -> [Arc<&str>; 2] {
    let shared = Arc::new(text);
    [Arc::clone(&shared), shared]
}

pub fn pointer_rows(text: &str) -> Vec<Option<Rc<(&str, &[u8])>>> {
    let shared = Rc::new((text, text.as_bytes()));
    vec![Some(Rc::clone(&shared)), None, Some(shared)]
}
