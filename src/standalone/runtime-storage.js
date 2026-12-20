export function runtime_storage() {
  return `
use std::collections::BTreeSet;
use std::rc::Weak;

macro_rules! owners {
    ($($kind:ident($value:ty)),+ $(,)?) => {
        #[derive(Clone)]
        enum Owner { $($kind(Weak<$value>)),+ }

        impl Owner {
            fn id(&self) -> usize {
                match self { $(Self::$kind(value) => value.as_ptr() as *const () as usize),+ }
            }

            fn alive(&self) -> bool {
                match self { $(Self::$kind(value) => value.strong_count() != 0),+ }
            }
        }
    };
}

owners! {
    Fields(RefCell<BTreeMap<String, V>>),
    Record(Record),
    Array(RefCell<Vec<V>>),
    Sequence(Vec<V>),
    Instance(Instance),
    Closure(Closure),
    Method(BoundMethod),
    Slot(RefCell<V>),
    Task(RefCell<Option<DeferredTask>>),
    Cursor(CursorState),
    Native(dyn NativeOwner),
}

impl V {
    fn owner(&self) -> Option<Owner> {
        Some(match self {
            Self::Record(value) => Owner::Record(Rc::downgrade(value)),
            Self::Dictionary(value) => Owner::Fields(Rc::downgrade(value)),
            Self::Array(value, _) => Owner::Array(Rc::downgrade(value)),
            Self::Sequence(value) => Owner::Sequence(Rc::downgrade(value)),
            Self::Instance(value) => Owner::Instance(Rc::downgrade(value)),
            Self::Callable(value) => return value.owner(),
            Self::Task(value) => Owner::Task(Rc::downgrade(&value.0)),
            Self::Cursor(value) => Owner::Cursor(Rc::downgrade(&value.0)),
            Self::Native(value) => return value.owner(),
            _ => return None,
        })
    }
}

impl Callable {
    fn owner(&self) -> Option<Owner> {
        match &self.body {
            CallableBody::Named(..) => None,
            CallableBody::Closure(value) => Some(Owner::Closure(Rc::downgrade(value))),
            CallableBody::Method(value) => Some(Owner::Method(Rc::downgrade(value))),
        }
    }
}

impl Capture {
    fn owner(&self) -> Option<Owner> {
        match self {
            Self::Value(value) => value.owner(),
            Self::Slot(slot) => Some(Owner::Slot(Rc::downgrade(slot))),
        }
    }
}

impl Owner {
    fn enqueue_children(&self, pending: &mut Vec<Self>) {
        match self {
            Self::Fields(value) => if let Some(value) = value.upgrade() {
                pending.extend(value.borrow().values().filter_map(V::owner));
            },
            Self::Record(value) => if let Some(value) = value.upgrade() {
                pending.extend(value.borrow().values().filter_map(V::owner));
            },
            Self::Array(value) => if let Some(value) = value.upgrade() {
                pending.extend(value.borrow().iter().filter_map(V::owner));
            },
            Self::Sequence(value) => if let Some(value) = value.upgrade() {
                pending.extend(value.iter().filter_map(V::owner));
            },
            Self::Instance(value) => if let Some(value) = value.upgrade() {
                value.fields.enqueue_owners(pending);
            },
            Self::Slot(value) => if let Some(value) = value.upgrade() {
                pending.extend(value.borrow().owner());
            },
            Self::Closure(value) => if let Some(value) = value.upgrade() {
                pending.extend(value.captures.iter().filter_map(Capture::owner));
            },
            Self::Method(value) => if let Some(value) = value.upgrade() {
                pending.extend(value.receiver.owner());
            },
            Self::Task(value) => if let Some(value) = value.upgrade() {
                if let Some(task) = &*value.borrow() {
                    pending.extend(task.captures.iter().filter_map(Capture::owner));
                }
            },
            Self::Cursor(value) => if let Some(value) = value.upgrade() {
                value.enqueue_owners(pending);
            },
            Self::Native(value) => if let Some(value) = value.upgrade() {
                value.enqueue_owners(pending);
            },
        }
    }
}

fn check_owner(destination: usize, incoming: Option<Owner>, message: &str) {
    let Some(incoming) = incoming else { return; };
    let mut pending = vec![incoming];
    let mut seen = BTreeSet::new();
    while let Some(owner) = pending.pop() {
        if !owner.alive() { continue; }
        let id = owner.id();
        if id == destination { fault(message); }
        if seen.insert(id) { owner.enqueue_children(&mut pending); }
    }
}

fn check_write(receiver: &V, incoming: &V) {
    if let Some(owner) = receiver.owner() { check_owner(owner.id(), incoming.owner(), "Cyclic container storage"); }
}

fn check_slot_write(receiver: &SharedSlot, incoming: &V) {
    check_owner(Rc::as_ptr(receiver) as usize, incoming.owner(), "Cyclic captured binding storage");
}
`;
}
