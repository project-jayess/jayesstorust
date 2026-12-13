export function runtime_module_state() {
  return `
pub type Global = std::thread::LocalKey<RefCell<Option<V>>>;

pub fn get_global(storage: &'static Global, name: &str) -> V {
    storage.with_borrow(|slot| {
        slot.clone().unwrap_or_else(|| fault(&format!("Module binding '{name}' read before initialization")))
    })
}

pub fn init_global(storage: &'static Global, value: V) {
    storage.set(Some(value));
}

pub fn set_global(storage: &'static Global, value: V) {
    storage.with_borrow_mut(|slot| {
        if slot.is_none() { fault("Module binding assigned before initialization"); }
        *slot = Some(value);
    });
}
`;
}
