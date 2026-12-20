export function runtime_captures() {
  return `
type SharedSlot = Rc<RefCell<V>>;

pub enum Capture {
    Value(V),
    Slot(SharedSlot),
}

impl Capture {
    pub fn value(&self) -> V {
        let Self::Value(value) = self else { unreachable!("Invalid Jayess value capture"); };
        value.clone()
    }

    pub fn slot(&self) -> Slot {
        let Self::Slot(value) = self else { unreachable!("Invalid Jayess slot capture"); };
        observe_capture(self);
        Slot { storage: RefCell::new(LocalStorage::Shared(value.clone())), producer: None, owner: RefCell::new(None) }
    }
}

enum LocalStorage {
    Direct(V),
    Shared(SharedSlot),
}

pub struct Slot {
    storage: RefCell<LocalStorage>,
    producer: Option<Weak<CursorState>>,
    owner: RefCell<Option<OwnerLease>>,
}

impl Slot {
    pub fn new(value: V) -> Self {
        let producer = producer_slot();
        let owner = producer_value(&producer, &value);
        Self { storage: RefCell::new(LocalStorage::Direct(value)), producer, owner: RefCell::new(owner) }
    }

    pub fn read(&self) -> V {
        match &*self.storage.borrow() {
            LocalStorage::Direct(value) => value.clone(),
            LocalStorage::Shared(value) => value.borrow().clone(),
        }
    }

    pub fn write(&self, incoming: V) {
        match &mut *self.storage.borrow_mut() {
            LocalStorage::Direct(value) => {
                let owner = producer_value(&self.producer, &incoming);
                *value = incoming;
                *self.owner.borrow_mut() = owner;
            }
            LocalStorage::Shared(value) => {
                check_slot_write(value, &incoming);
                *value.borrow_mut() = incoming;
            }
        }
    }

    pub fn capture(&self) -> Capture {
        let mut storage = self.storage.borrow_mut();
        let producer = match &*storage {
            LocalStorage::Shared(value) => {
                let capture = Capture::Slot(value.clone());
                observe_capture(&capture);
                return capture;
            }
            LocalStorage::Direct(value) => check_producer_capture(&self.producer, value),
        };
        let LocalStorage::Direct(value) = std::mem::replace(&mut *storage, LocalStorage::Direct(V::Null)) else {
            unreachable!("Jayess capture must start from local storage");
        };
        let value = Rc::new(RefCell::new(value));
        if let Some(producer) = producer {
            let owner = Owner::Slot(Rc::downgrade(&value));
            *self.owner.borrow_mut() = Some(OwnerLease::new(&producer, owner));
        }
        *storage = LocalStorage::Shared(value.clone());
        let capture = Capture::Slot(value);
        observe_capture(&capture);
        capture
    }
}
`;
}
