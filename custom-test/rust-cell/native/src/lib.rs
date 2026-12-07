use std::{cell::Cell, rc::Rc};

pub fn advance(value: &Cell<(i16, bool)>) -> &Cell<(i16, bool)> {
    let (score, ready) = value.get();
    value.set((score + 23, !ready));
    value
}

pub fn values() -> Rc<Cell<Option<i16>>> {
    thread_local! {
        static VALUE: Rc<Cell<Option<i16>>> = Rc::new(Cell::new(Some(42)));
    }
    VALUE.with(Rc::clone)
}

pub fn empty() -> Cell<Option<i16>> {
    Cell::new(None)
}
