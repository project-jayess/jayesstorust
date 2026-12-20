export function runtime_cursor_ownership() {
  return `
std::thread_local! {
    static ACTIVE_CURSOR: RefCell<Option<Weak<CursorState>>> = const { RefCell::new(None) };
}

struct CursorScope {
    outer_cursor: Option<Weak<CursorState>>,
    outer_owners: Option<Rc<ObservationScope>>,
}

impl CursorScope {
    fn enter(cursor: &Cursor) -> Self {
        Self {
            outer_cursor: ACTIVE_CURSOR.replace(Some(Rc::downgrade(&cursor.0))),
            outer_owners: ACTIVE_OWNERS.take(),
        }
    }
}

impl Drop for CursorScope {
    fn drop(&mut self) {
        ACTIVE_CURSOR.replace(self.outer_cursor.take());
        ACTIVE_OWNERS.replace(self.outer_owners.take());
    }
}

fn active_cursor() -> Option<Rc<CursorState>> {
    ACTIVE_CURSOR.with_borrow(|active| active.as_ref().and_then(Weak::upgrade))
}

fn observe_owner(cursor: &Rc<CursorState>, owner: Option<Owner>) {
    let Some(owner) = owner else { return; };
    if let Some(scope) = ACTIVE_OWNERS.with_borrow(|scope| scope.clone()) {
        scope.observe(cursor, owner);
    } else if !cursor.owners.borrow().persistent(owner.id()) {
        check_owner(Rc::as_ptr(cursor) as usize, Some(owner.clone()), "Cyclic generator storage");
        cursor.owners.borrow_mut().add(owner, true);
    }
}

fn producer_slot() -> Option<Weak<CursorState>> {
    if !observations_may_suspend() { return None; }
    active_cursor().map(|cursor| Rc::downgrade(&cursor))
}

fn check_producer_capture(producer: &Option<Weak<CursorState>>, value: &V) -> Option<Rc<CursorState>> {
    let cursor = producer.as_ref().and_then(Weak::upgrade)?;
    check_owner(Rc::as_ptr(&cursor) as usize, value.owner(), "Cyclic generator storage");
    Some(cursor)
}

fn producer_value(producer: &Option<Weak<CursorState>>, value: &V) -> Option<OwnerLease> {
    let owner = value.owner()?;
    let cursor = check_producer_capture(producer, value)?;
    Some(OwnerLease::new(&cursor, owner))
}

pub fn local_owner(value: &V) -> Option<OwnerLease> {
    producer_value(&producer_slot(), value)
}

fn observe_value(value: &V) {
    if let Some(cursor) = active_cursor() { observe_owner(&cursor, value.owner()); }
}

fn observe_capture(capture: &Capture) {
    if let Some(cursor) = active_cursor() { observe_owner(&cursor, capture.owner()); }
}

impl V {
    fn observed(self) -> Self {
        observe_value(&self);
        self
    }
}

impl Clone for V {
    fn clone(&self) -> Self {
        observe_value(self);
        match self {
            Self::Null => Self::Null,
            Self::Bool(value) => Self::Bool(*value),
            Self::Number(value) => Self::Number(*value),
            Self::Text(value) => Self::Text(value.clone()),
            Self::Bytes(value) => Self::Bytes(value.clone()),
            Self::Json(value) => Self::Json(value.clone()),
            Self::Native(value) => Self::Native(value.clone()),
            Self::Array(value, mutable) => Self::Array(value.clone(), *mutable),
            Self::Sequence(value) => Self::Sequence(value.clone()),
            Self::Record(value) => Self::Record(value.clone()),
            Self::Dictionary(value) => Self::Dictionary(value.clone()),
            Self::Class(value) => Self::Class(value),
            Self::Instance(value) => Self::Instance(value.clone()),
            Self::Callable(value) => Self::Callable(value.clone()),
            Self::Task(value) => Self::Task(value.clone()),
            Self::Cursor(value) => Self::Cursor(value.clone()),
            Self::Thread(value) => Self::Thread(value.clone()),
            Self::Channel(value) => Self::Channel(value.clone()),
            Self::Cancellation(value) => Self::Cancellation(value.clone()),
        }
    }
}
`;
}
