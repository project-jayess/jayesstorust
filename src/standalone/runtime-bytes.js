export function runtime_bytes() {
  return `
impl V {
    fn bytes(items: Vec<u8>) -> Self {
        Self::Bytes(Rc::new(RefCell::new(items)))
    }
}

fn byte_buffer(value: &V) -> &RefCell<Vec<u8>> {
    let V::Bytes(bytes) = value else { fault("Expected a byte buffer"); };
    bytes
}

pub fn borrow_bytes(value: &V) -> std::cell::Ref<'_, Vec<u8>> {
    byte_buffer(value).try_borrow().unwrap_or_else(|_| fault("Conflicting byte buffer borrow"))
}

pub fn borrow_bytes_mut(value: &V) -> std::cell::RefMut<'_, Vec<u8>> {
    byte_buffer(value).try_borrow_mut().unwrap_or_else(|_| fault("Conflicting byte buffer borrow"))
}

pub fn copied_bytes(value: &[u8]) -> V { V::bytes(value.to_vec()) }

pub fn fixed_bytes<const N: usize>(value: &V) -> [u8; N] {
    let items = borrow_bytes(value);
    items.as_slice().try_into().unwrap_or_else(|_| byte_width(N))
}

pub fn byte_width(expected: usize) -> ! {
    fault(&format!("Rust fixed byte array requires {expected} bytes"))
}

fn checked_byte(value: &V) -> u8 {
    let value = number(value);
    if value.fract() != 0.0 || !(0.0..=255.0).contains(&value) {
        fault("Expected a whole byte value from 0 through 255");
    }
    value as u8
}

fn byte_index(value: &V, operation: &str) -> usize {
    index(value).unwrap_or_else(|| fault(&format!("bytes.{operation}: index must be a nonnegative integer in range")))
}

pub fn bytes_fromUtf8(args: Vec<V>) -> V { copied_bytes(text(&args[0]).as_bytes()) }

pub fn bytes_fromArray(args: Vec<V>) -> V {
    V::bytes(with_items(&args[0], |items| items.iter().map(checked_byte).collect()))
}

pub fn bytes_toUtf8(args: Vec<V>) -> V {
    let bytes = borrow_bytes(&args[0]);
    let decoded = std::str::from_utf8(&bytes).unwrap_or_else(|error| fault(&format!("bytes.toUtf8: {error}")));
    V::text(decoded)
}

pub fn bytes_toArray(args: Vec<V>) -> V {
    V::sequence(borrow_bytes(&args[0]).iter().map(|byte| V::Number(f64::from(*byte))).collect())
}

pub fn bytes_length(args: Vec<V>) -> V { V::Number(borrow_bytes(&args[0]).len() as f64) }

pub fn bytes_get(args: Vec<V>) -> V {
    let offset = byte_index(&args[1], "get");
    let bytes = borrow_bytes(&args[0]);
    let byte = bytes.get(offset).unwrap_or_else(|| fault("bytes.get: index out of bounds"));
    V::Number(f64::from(*byte))
}

pub fn bytes_set(args: Vec<V>) -> V {
    let offset = byte_index(&args[1], "set");
    let byte = checked_byte(&args[2]);
    {
        let mut bytes = borrow_bytes_mut(&args[0]);
        let slot = bytes.get_mut(offset).unwrap_or_else(|| fault("bytes.set: index out of bounds"));
        *slot = byte;
    }
    arg(&args, 0)
}

pub fn bytes_fill(args: Vec<V>) -> V {
    let byte = checked_byte(&args[1]);
    borrow_bytes_mut(&args[0]).fill(byte);
    arg(&args, 0)
}

pub fn bytes_isBytes(args: Vec<V>) -> V { V::Bool(matches!(args[0], V::Bytes(_))) }
`;
}
