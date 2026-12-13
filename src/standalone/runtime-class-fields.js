export function runtime_class_fields() {
  return `
#[derive(Default)]
struct ClassSlot {
    value: Option<V>,
    kind: &'static str,
}

type NamedClassSlots = BTreeMap<Rc<str>, ClassSlot>;

#[derive(Default)]
struct ClassSlots {
    public: NamedClassSlots,
    public_order: Vec<Rc<str>>,
    private: BTreeMap<&'static str, NamedClassSlots>,
}

#[derive(Default)]
pub struct ClassFields(RefCell<ClassSlots>);

impl ClassSlot {
    fn read(&self, name: &str) -> V {
        self.value.clone().unwrap_or_else(|| fault(&format!("Class field '{name}' read before initialization")))
    }

    fn check_kind(&self, name: &str, value: &V) {
        if !self.kind.is_empty() && value_kind(value) != self.kind {
            fault(&format!("Class field '{name}' requires {} values", self.kind));
        }
    }
}

impl ClassFields {
    fn reserve(&self, owner: &'static Class, keys: &[ClassKey], names: &ClassNames) {
        let mut slots = self.0.borrow_mut();
        for &key in keys {
            let name = Rc::<str>::from(key.selected(names));
            if key.private() {
                slots.private.entry(owner.id).or_default().entry(name).or_default();
            } else if !slots.public.contains_key(&name) {
                slots.public_order.push(name.clone());
                slots.public.insert(name, ClassSlot::default());
            }
        }
    }

    fn read(&self, key: &str, private: Option<&'static Class>) -> Option<V> {
        let slots = self.0.borrow();
        let fields = match private {
            Some(owner) => slots.private.get(owner.id)?,
            None => &slots.public,
        };
        fields.get(key).map(|slot| slot.read(key))
    }

    fn set(&self, key: &str, private: Option<&'static Class>, value: V, initial: Option<&'static str>) {
        let mut slots = self.0.borrow_mut();
        let fields = match private {
            Some(owner) => slots.private.get_mut(owner.id).unwrap_or_else(|| fault("Unknown private layout")),
            None => &mut slots.public,
        };
        let slot = fields.get_mut(key).unwrap_or_else(|| fault(&format!("Unknown class field '{key}'")));
        if let Some(kind) = initial {
            if slot.kind.is_empty() { slot.kind = kind; }
        } else if slot.value.is_none() {
            fault(&format!("Class field '{key}' assigned before initialization"));
        }
        slot.check_kind(key, &value);
        slot.value = Some(value);
    }

    fn enqueue_owners(&self, pending: &mut Vec<Owner>) {
        let slots = self.0.borrow();
        let fields = slots.public.values().chain(slots.private.values().flat_map(|fields| fields.values()));
        pending.extend(fields.filter_map(|slot| slot.value.as_ref().and_then(V::owner)));
    }

    fn has_fields(&self) -> bool {
        let slots = self.0.borrow();
        !slots.public.is_empty() || slots.private.values().any(|fields| !fields.is_empty())
    }

    fn public_values(&self) -> BTreeMap<String, V> {
        self.0.borrow().public.iter().map(|(key, slot)| (key.to_string(), slot.read(key))).collect()
    }

    fn public_entries(&self) -> Vec<(String, V)> {
        let slots = self.0.borrow();
        slots.public_order.iter().map(|key| (key.to_string(), slots.public[key].read(key))).collect()
    }

    fn public_keys(&self) -> Vec<V> {
        self.0.borrow().public_order.iter().map(V::text).collect()
    }
}
`;
}
