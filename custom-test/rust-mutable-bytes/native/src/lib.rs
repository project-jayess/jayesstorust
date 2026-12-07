pub fn add(bytes: &mut[u8], amount: u8) {
    bytes[0] += amount;
}

pub fn append(bytes: Option<&mut Vec<u8>>) {
    if let Some(bytes) = bytes {
        bytes.push(42);
    }
}

pub fn copy(source: &[u8], destination: &mut [u8]) {
    destination.copy_from_slice(source);
}

pub fn update_then_fail(bytes: &mut [u8]) -> Result<(), String> {
    bytes[0] = 42;
    Err("after mutation".into())
}
