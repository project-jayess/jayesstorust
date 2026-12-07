use std::{cell::RefCell, rc::Rc};

pub fn update(input: &core::cell::RefCell<(Vec<u8>, i16)>) -> RefCell<(Vec<u8>, i16)> {
    let mut value = input.borrow_mut();
    value.0.push(23);
    value.1 += 23;
    RefCell::new(value.clone())
}

pub fn shared() -> Rc<RefCell<Vec<u8>>> {
    thread_local! {
        static SOURCE: Rc<RefCell<Vec<u8>>> = Rc::new(RefCell::new(vec![19]));
    }
    SOURCE.with(Rc::clone)
}

pub fn locked() -> Rc<RefCell<String>> {
    let cell = Rc::new(RefCell::new(String::from("busy")));
    std::mem::forget(cell.borrow_mut());
    cell
}
