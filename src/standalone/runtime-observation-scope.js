export function runtimeObservationScope() {
  return `
std::thread_local! {
    static ACTIVE_OWNERS: RefCell<Option<Rc<ObservationScope>>> = const { RefCell::new(None) };
}

struct ObservationScope {
    may_suspend: bool,
    leases: RefCell<BTreeMap<usize, OwnerLease>>,
}

impl ObservationScope {
    fn new(may_suspend: bool) -> Rc<Self> {
        Rc::new(Self { may_suspend, leases: RefCell::new(BTreeMap::new()) })
    }

    fn observe(&self, cursor: &Rc<CursorState>, owner: Owner) {
        let id = owner.id();
        if self.leases.borrow().contains_key(&id) { return; }
        if self.may_suspend && !cursor.owners.borrow().persistent(id) {
            check_owner(Rc::as_ptr(cursor) as usize, Some(owner.clone()), "Cyclic generator storage");
        }
        self.leases.borrow_mut().insert(id, OwnerLease::new(cursor, owner));
    }
}

struct ObservationGuard(Option<Rc<ObservationScope>>);

impl ObservationGuard {
    fn enter(scope: Rc<ObservationScope>) -> Self { Self(ACTIVE_OWNERS.replace(Some(scope))) }
}

impl Drop for ObservationGuard {
    fn drop(&mut self) { ACTIVE_OWNERS.replace(self.0.take()); }
}

fn observations_may_suspend() -> bool {
    ACTIVE_OWNERS.with_borrow(|scope| scope.as_ref().is_none_or(|scope| scope.may_suspend))
}
`;
}
