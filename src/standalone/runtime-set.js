export function runtimeSet() {
  return `
struct OrderedSet(RefCell<Vec<V>>);

impl NativeOwner for OrderedSet {
    fn enqueue_owners(&self, pending: &mut Vec<Owner>) {
        pending.extend(self.0.borrow().iter().filter_map(V::owner));
    }
    fn truthy(&self) -> bool { !self.0.borrow().is_empty() }
}

fn set_handle(value: &V) -> Rc<OrderedSet> { native_payload(value, "setHandle") }
fn set_data(values: Vec<V>) -> V { V::retained_native("setHandle", OrderedSet(RefCell::new(values))) }
fn set_contains(values: &[V], value: &V) -> bool { values.iter().any(|item| collection_equal(item, value)) }

pub fn set_create(_: Vec<V>) -> V { set_data(Vec::new()) }
pub fn set_isSet(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "setHandle") }
pub fn set_size(args: Vec<V>) -> V { V::Number(set_handle(&args[0]).0.borrow().len() as f64) }

pub fn set_fromValues(args: Vec<V>) -> V {
    let values = with_items(&args[0], |items| {
        let mut values = Vec::new();
        for value in items {
            require_collection_member(value);
            ordered_add_value(&mut values, value.clone(), collection_equal);
        }
        values
    });
    set_data(values)
}

pub fn set_add(args: Vec<V>) -> V {
    let value = args[1].clone();
    require_collection_member(&value);
    check_write(&args[0], &value);
    ordered_add_value(&mut set_handle(&args[0]).0.borrow_mut(), value, collection_equal);
    args[0].clone()
}

pub fn set_has(args: Vec<V>) -> V {
    require_collection_member(&args[1]);
    V::Bool(set_contains(&set_handle(&args[0]).0.borrow(), &args[1]))
}

pub fn set_deleteValue(args: Vec<V>) -> V {
    require_collection_member(&args[1]);
    let handle = set_handle(&args[0]);
    let mut values = handle.0.borrow_mut();
    let before = values.len();
    values.retain(|value| !collection_equal(value, &args[1]));
    V::Bool(before != values.len())
}

pub fn set_clear(args: Vec<V>) -> V {
    set_handle(&args[0]).0.borrow_mut().clear();
    args[0].clone()
}

pub fn set_values(args: Vec<V>) -> V { V::sequence(set_handle(&args[0]).0.borrow().clone()) }
pub fn set_entries(args: Vec<V>) -> V {
    V::sequence(set_handle(&args[0]).0.borrow().iter().map(|value| V::array(vec![value.clone(), value.clone()])).collect())
}

pub fn set_union(args: Vec<V>) -> V {
    let mut values = set_handle(&args[0]).0.borrow().clone();
    for value in set_handle(&args[1]).0.borrow().iter() {
        ordered_add_value(&mut values, value.clone(), collection_equal);
    }
    set_data(values)
}

fn set_subset(args: &[V], present: bool) -> V {
    let right = set_handle(&args[1]);
    let right = right.0.borrow();
    let values = set_handle(&args[0]).0.borrow().iter()
        .filter(|value| set_contains(&right, value) == present).cloned().collect();
    set_data(values)
}

pub fn set_intersection(args: Vec<V>) -> V { set_subset(&args, true) }
pub fn set_difference(args: Vec<V>) -> V { set_subset(&args, false) }
`;
}
