export function runtimeNativeValue() {
  return `
#[derive(Clone)]
pub struct NativeValue {
    kind: &'static str,
    payload: Rc<dyn std::any::Any>,
    retained: Option<Rc<dyn NativeOwner>>,
}

trait NativeOwner {
    fn enqueue_owners(&self, pending: &mut Vec<Owner>);
    fn truthy(&self) -> bool { true }
    fn member(&self, _receiver: &V, _name: &str) -> Option<V> { None }
}

impl NativeValue {
    fn owner(&self) -> Option<Owner> {
        self.retained.as_ref().map(|payload| Owner::Native(Rc::downgrade(payload)))
    }

    fn truthy(&self) -> bool {
        plain_scene_markup(self).is_none_or(|markup| !markup.is_empty())
            && self.retained.as_ref().is_none_or(|payload| payload.truthy())
    }
}

impl V {
    // These payloads contain closed Rust data and cannot retain Jayess values.
    fn native_value<T: 'static>(kind: &'static str, payload: T) -> Self {
        Self::native_shared(kind, Rc::new(payload))
    }

    fn native_shared<T: 'static>(kind: &'static str, payload: Rc<T>) -> Self {
        Self::Native(NativeValue { kind, payload, retained: None })
    }

    fn retained_native<T: NativeOwner + 'static>(kind: &'static str, payload: T) -> Self {
        Self::retained_shared(kind, Rc::new(payload))
    }

    fn retained_shared<T: NativeOwner + 'static>(kind: &'static str, payload: Rc<T>) -> Self {
        Self::Native(NativeValue { kind, retained: Some(payload.clone()), payload }).observed()
    }
}

fn native_payload<T: 'static>(value: &V, kind: &str) -> Rc<T> {
    if let V::Native(handle) = value {
        if handle.kind == kind {
            if let Ok(payload) = Rc::downcast(handle.payload.clone()) { return payload; }
        }
    }
    fault(&format!("Expected a {kind} value"))
}
`;
}
