export const runtimeDesktopValues = `
fn desktop_call<T>(operation: &str, invoke: impl FnOnce() -> T) -> T {
    std::panic::catch_unwind(std::panic::AssertUnwindSafe(invoke)).unwrap_or_else(|error| {
        if error.is::<JayessLocalThrow>() { std::panic::resume_unwind(error); }
        if let Some((_, message)) = error.downcast_ref::<(&str, String)>() { fault(message); }
        let message = error.downcast_ref::<String>().map(String::as_str)
            .or_else(|| error.downcast_ref::<&str>().copied())
            .unwrap_or("native desktop operation failed");
        fault(&format!("{operation}: {message}"))
    })
}

fn desktop_number(value: &V) -> f64 { number(value) }
fn desktop_string(value: &V) -> Rc<str> { Rc::from(text(value)) }
fn desktop_bytes(value: &V) -> Rc<RefCell<Vec<u8>>> {
    let V::Bytes(bytes) = value else { fault("Expected a byte buffer"); };
    bytes.clone()
}
fn desktop_boolean(value: &V) -> bool {
    let V::Bool(enabled) = value else { fault("Expected a boolean"); };
    *enabled
}

fn desktop_field(fields: &BTreeMap<String, V>, key: &str) -> V {
    fields.get(key).cloned().unwrap_or(V::Null)
}

fn desktop_options<T>(value: &V, project: impl FnOnce(&BTreeMap<String, V>) -> T) -> T {
    if matches!(value, V::Null) { return project(&BTreeMap::new()); }
    with_object_fields(value, project)
}

fn desktop_number_record<const N: usize>(keys: [&str; N], values: [f64; N]) -> V {
    V::record(keys.into_iter().zip(values.map(V::Number)).collect())
}

fn desktop_number_value(value: f64) -> V { V::Number(value) }
fn desktop_boolean_value(value: bool) -> V { V::Bool(value) }
fn desktop_string_value(value: Rc<str>) -> V { V::Text(value) }
fn desktop_optionalString_value(value: Option<Rc<str>>) -> V { value.map_or(V::Null, V::Text) }
fn desktop_null_value(_: ()) -> V { V::Null }

type DesktopPackedAsset = (&'static str, &'static [u8]);

pub fn packed_asset(format: &'static str, bytes: &'static [u8]) -> V {
    V::native_value("packedAsset", (format, bytes))
}

fn desktop_asset(value: &V) -> DesktopPackedAsset {
    *native_payload::<DesktopPackedAsset>(value, "packedAsset")
}
`;
