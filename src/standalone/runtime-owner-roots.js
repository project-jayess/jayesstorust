export function runtimeOwnerRoots() {
  return `
struct OwnerRoot {
    owner: Owner,
    persistent: bool,
    leases: usize,
}

#[derive(Default)]
struct OwnerRoots(BTreeMap<usize, OwnerRoot>);

impl OwnerRoots {
    fn add(&mut self, owner: Owner, persistent: bool) {
        let root = self.0.entry(owner.id()).or_insert(OwnerRoot { owner, persistent: false, leases: 0 });
        if persistent { root.persistent = true; }
        else { root.leases += 1; }
    }

    fn persistent(&self, id: usize) -> bool {
        self.0.get(&id).is_some_and(|root| root.persistent)
    }

    fn release(&mut self, id: usize) {
        let Some(root) = self.0.get_mut(&id) else { return; };
        root.leases -= 1;
        if root.leases == 0 && !root.persistent { self.0.remove(&id); }
    }

    fn clear(&mut self) { self.0.clear(); }

    fn prune(&mut self) { self.0.retain(|_, root| root.leases != 0 || root.owner.alive()); }

    fn enqueue(&self, pending: &mut Vec<Owner>) {
        pending.extend(self.0.values().map(|root| root.owner.clone()));
    }
}

pub struct OwnerLease {
    cursor: Weak<CursorState>,
    id: usize,
}

impl OwnerLease {
    fn new(cursor: &Rc<CursorState>, owner: Owner) -> Self {
        let id = owner.id();
        cursor.owners.borrow_mut().add(owner, false);
        Self { cursor: Rc::downgrade(cursor), id }
    }
}

impl Drop for OwnerLease {
    fn drop(&mut self) {
        if let Some(cursor) = self.cursor.upgrade() {
            cursor.owners.borrow_mut().release(self.id);
        }
    }
}
`;
}
