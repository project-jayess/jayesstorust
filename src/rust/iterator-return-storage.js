export const iteratorReturnStorage = `
// Unwind payloads must be Send. Keep the actual value on the generator's
// thread while the signal travels through suspended cleanup.
thread_local! {
    static JAYESS_RETURNS: std::cell::RefCell<(u64, std::collections::BTreeMap<u64, JayessCompletion>)> =
        std::cell::RefCell::new((0, std::collections::BTreeMap::new()));
}

pub(crate) struct JayessReturnSignal {
    owner: std::thread::ThreadId,
    id: u64,
}

impl JayessReturnSignal {
    pub(crate) fn new(value: JayessCompletion) -> Self {
        let id = JAYESS_RETURNS.with(|store| {
            let mut store = store.borrow_mut();
            let id = store.0;
            store.0 = id.checked_add(1).expect("Jayess generator return counter exhausted");
            store.1.insert(id, value);
            id
        });
        Self { owner: std::thread::current().id(), id }
    }

    pub(crate) fn take(&self) -> JayessCompletion {
        assert_eq!(self.owner, std::thread::current().id());
        JAYESS_RETURNS.with(|store| store.borrow_mut().1.remove(&self.id))
            .expect("Jayess generator return already consumed")
    }
}

impl Drop for JayessReturnSignal {
    fn drop(&mut self) {
        if self.owner == std::thread::current().id() {
            let _ = JAYESS_RETURNS.try_with(|store| store.borrow_mut().1.remove(&self.id));
        }
    }
}
`;
