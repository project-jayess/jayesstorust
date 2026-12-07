import { emitThrow } from "./emit-exceptions.js";
import { tarPath } from "./tar-path.js";

export function tarAppend(operation) {
  return `${tarPath}
    fn append_entry(
      builder: &mut jayess_tar::Builder<Vec<u8>>, path: &str, directory: bool, mode: f64, mtime: f64, data: &[u8],
    ) {
      if !valid_path(path) { ${emitThrow(`"${operation}: invalid entry path"`)} }
      if !(0.0..=4095.0).contains(&mode) || mode.fract() != 0.0 ||
          !(0.0..=9_007_199_254_740_991.0).contains(&mtime) || mtime.fract() != 0.0 {
        ${emitThrow(`"${operation}: invalid mode or modification time"`)}
      }
      let failed = |error: std::io::Error| -> ! { ${emitThrow(`format!("${operation}: {}", error)`)} };
      let mut header = jayess_tar::Header::new_ustar();
      header.set_path(path).unwrap_or_else(|error| failed(error));
      header.set_mode(mode as u32);
      header.set_mtime(mtime as u64);
      header.set_size(data.len() as u64);
      header.set_entry_type(if directory { jayess_tar::EntryType::Directory } else { jayess_tar::EntryType::Regular });
      header.set_cksum();
      builder.append(&header, data).unwrap_or_else(|error| failed(error));
    }
  `;
}
