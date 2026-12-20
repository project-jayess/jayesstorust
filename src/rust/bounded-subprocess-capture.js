export const captureBoundedSubprocess = `
fn capture_bounded<R: std::io::Read + Send + 'static>(
  pipe: R, limit: usize, stream: &'static str, failed: std::sync::Arc<std::sync::atomic::AtomicBool>,
) -> std::io::Result<std::thread::JoinHandle<std::io::Result<Vec<u8>>>> {
  std::thread::Builder::new().spawn(move || {
    use std::io::Read as _;
    let result = (|| {
      let mut bytes = Vec::new();
      pipe.take(limit as u64 + 1).read_to_end(&mut bytes)?;
      if bytes.len() > limit {
        return Err(std::io::Error::other(format!("{} byte limit exceeded", stream)));
      }
      Ok(bytes)
    })();
    if result.is_err() { failed.store(true, std::sync::atomic::Ordering::Relaxed); }
    result
  })
}
`;
