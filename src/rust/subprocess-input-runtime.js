export const startInputWriter = `std::thread::Builder::new().spawn(move || {
  match std::io::Write::write_all(&mut stdin, &input) {
    Err(error) if error.kind() == std::io::ErrorKind::BrokenPipe => Ok(()),
    result => result,
  }
})`;
