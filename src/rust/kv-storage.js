export const kvStorage = `
  fn valid_key(key: &str) -> bool {
    !key.is_empty() && !key.contains(['/', '\\\\', ':']) && !key.contains("..")
  }
  fn filename(key: &str) -> String {
    use std::fmt::Write as _;
    let mut file = String::from("key-");
    for byte in key.bytes() { write!(file, "{:02x}", byte).unwrap(); }
    file.push_str(".json");
    file
  }
  fn decode_key(file: &str) -> Option<String> {
    let digits = file.strip_prefix("key-")?.strip_suffix(".json")?;
    if digits.len() % 2 != 0 || !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) { return None; }
    let bytes = (0..digits.len()).step_by(2).map(|index|
      u8::from_str_radix(&digits[index..index + 2], 16)).collect::<Result<Vec<_>, _>>().ok()?;
    let key = String::from_utf8(bytes).ok()?;
    (valid_key(&key) && filename(&key) == file).then_some(key)
  }
`;

export const kvWrite = `
  fn replace(dir: &jayess_cap_std::fs::Dir, file: &str, bytes: &[u8]) -> std::io::Result<()> {
    use jayess_cap_std::fs::OpenOptions;
    use std::io::{ErrorKind, Write};
    use std::sync::atomic::{AtomicU64, Ordering};
    static NEXT: AtomicU64 = AtomicU64::new(0);
    let (temporary, mut output) = loop {
      let temporary = format!(".pending-{}-{}", std::process::id(), NEXT.fetch_add(1, Ordering::Relaxed));
      match dir.open_with(&temporary, OpenOptions::new().write(true).create_new(true)) {
        Ok(file) => break (temporary, file),
        Err(error) if error.kind() == ErrorKind::AlreadyExists => continue,
        Err(error) => return Err(error),
      }
    };
    let result = output.write_all(bytes);
    drop(output);
    let result = result.and_then(|_| dir.rename(&temporary, dir, file));
    if result.is_err() { let _ = dir.remove_file(&temporary); }
    result
  }
`;
