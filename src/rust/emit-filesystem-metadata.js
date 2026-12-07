import { emitAggregate } from "./emit-object.js";

export function emitFilesystemMetadata(filename, complete, inspectLink = false) {
  const readMetadata = inspectLink ? "symlink_metadata" : "metadata";
  const present = ["true", "metadata.is_file()", "metadata.is_dir()",
    "if metadata.is_file() { metadata.len() as f64 } else { 0.0 }"];
  const absent = ["false", "false", "false", "0.0_f64"];
  if (inspectLink) {
    present.push("metadata.file_type().is_symlink()");
    absent.push("false");
  }
  return `{
    let metadata = ${complete(`match std::fs::${readMetadata}(${filename}) {
      Ok(metadata) => Ok(Some(metadata)),
      Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(None),
      Err(error) => Err(error),
    }`)};
    match metadata {
      Some(metadata) => ${emitAggregate(present)},
      None => ${emitAggregate(absent)},
    }
  }`;
}

