export const localExceptionRuntime = `
type JayessLocalValues = std::collections::HashMap<u64, Box<dyn std::any::Any>>;

std::thread_local! {
    static JAYESS_LOCAL_VALUES: std::cell::RefCell<JayessLocalValues> = Default::default();
    static JAYESS_NEXT_LOCAL_THROW: std::cell::Cell<u64> = const { std::cell::Cell::new(0) };
}

struct JayessLocalThrow {
    origin: std::thread::ThreadId,
    key: Option<u64>,
}

impl JayessLocalThrow {
    fn new<T: 'static>(value: T) -> Self {
        let key = JAYESS_NEXT_LOCAL_THROW.with(|next| {
            let key = next.get();
            next.set(key.checked_add(1).expect("Jayess local exception identifier exhausted"));
            key
        });
        JAYESS_LOCAL_VALUES.with(|values| values.borrow_mut().insert(key, Box::new(value)));
        Self { origin: std::thread::current().id(), key: Some(key) }
    }

    fn take(&mut self) -> Option<Box<dyn std::any::Any>> {
        if self.origin != std::thread::current().id() { return None; }
        let key = self.key.take()?;
        JAYESS_LOCAL_VALUES.try_with(|values| values.borrow_mut().remove(&key)).ok().flatten()
    }

    fn take_value<T: 'static>(&mut self) -> T {
        let value = self.take().expect("Jayess typed exception must stay on its originating thread");
        *value.downcast::<T>().unwrap_or_else(|_| panic!("Invalid Jayess typed exception type"))
    }
}

impl Drop for JayessLocalThrow {
    fn drop(&mut self) {
        // A finally transfer can discard the exception. Drop its value after releasing the map borrow.
        drop(self.take());
    }
}

fn jayess_raise_local<T: 'static>(value: T) -> ! {
    std::panic::resume_unwind(Box::new(JayessLocalThrow::new(value)))
}

fn jayess_take_local<T: 'static>(mut thrown: Box<JayessLocalThrow>) -> T {
    thrown.take_value()
}
`;
