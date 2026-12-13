export function runtime_call_ownership() {
  return `
struct CallOwnerScope {
    cursor: Rc<CursorState>,
    outer: Option<Vec<usize>>,
}

impl CallOwnerScope {
    fn enter(cursor: Rc<CursorState>) -> Self {
        Self { cursor, outer: ACTIVE_CALL_OWNERS.replace(Some(Vec::new())) }
    }
}

impl Drop for CallOwnerScope {
    fn drop(&mut self) {
        let temporary = ACTIVE_CALL_OWNERS.replace(self.outer.take()).expect("Missing call owner scope");
        let mut owners = self.cursor.owners.borrow_mut();
        for id in temporary { owners.remove(&id); }
    }
}

pub fn scoped_call(body: impl FnOnce() -> V) -> V {
    let Some(cursor) = active_cursor() else { return body(); };
    let scope = CallOwnerScope::enter(cursor);
    let outcome = std::panic::catch_unwind(std::panic::AssertUnwindSafe(body));
    drop(scope);
    match outcome {
        Ok(value) => value.observed(),
        Err(payload) => match caught(payload) {
            Ok(value) => raise(value.observed()),
            Err(payload) => std::panic::resume_unwind(payload),
        },
    }
}
`;
}
