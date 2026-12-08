import { emitThrow } from "./emit-exceptions.js";

export function emitStreamCopy([source, destination]) {
  return `{
    let source = ${source};
    let destination = ${destination};
    (|| -> std::io::Result<()> {
      let mut reader = std::fs::File::open(&*source)?;
      if !reader.metadata()?.is_file() {
        return Err(std::io::Error::new(std::io::ErrorKind::InvalidInput, "source must be a regular file"));
      }
      let mut writer = std::fs::OpenOptions::new().write(true).create_new(true).open(&*destination)?;
      std::io::copy(&mut reader, &mut writer)?;
      Ok(())
    })().unwrap_or_else(|error| {
      ${emitThrow('format!("stream.copySync: {}", error)')}
    })
  }`;
}
