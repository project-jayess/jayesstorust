export function runtimeMap() {
  return `
#[derive(Default)]
struct OrderedMap(RefCell<Vec<(V, V)>>);

impl NativeOwner for OrderedMap {
    fn enqueue_owners(&self, pending: &mut Vec<Owner>) {
        for (key, value) in self.0.borrow().iter() {
            pending.extend(key.owner());
            pending.extend(value.owner());
        }
    }
    fn truthy(&self) -> bool { !self.0.borrow().is_empty() }
}

fn map_handle(value: &V) -> Rc<OrderedMap> { native_payload(value, "mapHandle") }

fn map_pair(value: &V) -> (V, V) {
    let V::Array(pair, false) = value else { fault("Map entries require fixed pairs"); };
    let pair = pair.borrow();
    let [key, value] = pair.as_slice() else { fault("Map entries require two values"); };
    (key.clone(), value.clone())
}

fn map_update(map: &V, pairs: Vec<(V, V)>) {
    for (key, value) in &pairs {
        require_collection_member(key);
        require_collection_member(value);
        check_write(map, key);
        check_write(map, value);
    }
    let handle = map_handle(map);
    let mut entries = handle.0.borrow_mut();
    for (key, value) in pairs { ordered_set_pair(&mut entries, key, value, collection_equal); }
}

pub fn map_create(_: Vec<V>) -> V { V::retained_native("mapHandle", OrderedMap::default()) }
pub fn map_isMap(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "mapHandle") }

pub fn map_fromEntries(args: Vec<V>) -> V {
    let map = map_create(Vec::new());
    map_update(&map, with_items(&args[0], |items| items.iter().map(map_pair).collect()));
    map
}

pub fn map_set(args: Vec<V>) -> V {
    map_update(&args[0], vec![(args[1].clone(), args[2].clone())]);
    args[0].clone()
}

pub fn map_setAll(args: Vec<V>) -> V {
    map_update(&args[0], with_items(&args[1], |items| items.iter().map(map_pair).collect()));
    args[0].clone()
}

fn map_find<R>(args: &[V], read: impl FnOnce(Option<&(V, V)>) -> R) -> R {
    require_collection_member(&args[1]);
    let handle = map_handle(&args[0]);
    let entries = handle.0.borrow();
    read(entries.iter().find(|(key, _)| collection_equal(key, &args[1])))
}

pub fn map_get(args: Vec<V>) -> V { map_find(&args, |entry| entry.map_or(V::Null, |(_, value)| value.clone())) }
pub fn map_has(args: Vec<V>) -> V { map_find(&args, |entry| V::Bool(entry.is_some())) }
pub fn map_size(args: Vec<V>) -> V { V::Number(map_handle(&args[0]).0.borrow().len() as f64) }

pub fn map_deleteKey(args: Vec<V>) -> V {
    let key = &args[1];
    require_collection_member(key);
    let handle = map_handle(&args[0]);
    let mut entries = handle.0.borrow_mut();
    let before = entries.len();
    entries.retain(|(item, _)| !collection_equal(item, key));
    V::Bool(before != entries.len())
}

pub fn map_deleteAll(args: Vec<V>) -> V {
    with_items(&args[1], |keys| {
        keys.iter().for_each(require_collection_member);
        map_handle(&args[0]).0.borrow_mut().retain(|(item, _)| !keys.iter().any(|key| collection_equal(item, key)));
    });
    args[0].clone()
}

pub fn map_clear(args: Vec<V>) -> V {
    map_handle(&args[0]).0.borrow_mut().clear();
    args[0].clone()
}

fn map_snapshot(value: &V, item: impl Fn(&V, &V) -> V) -> V {
    V::sequence(map_handle(value).0.borrow().iter().map(|(key, value)| item(key, value)).collect())
}

pub fn map_keys(args: Vec<V>) -> V { map_snapshot(&args[0], |key, _| key.clone()) }
pub fn map_values(args: Vec<V>) -> V { map_snapshot(&args[0], |_, value| value.clone()) }
pub fn map_entries(args: Vec<V>) -> V { map_snapshot(&args[0], |key, value| V::array(vec![key.clone(), value.clone()])) }
`;
}
