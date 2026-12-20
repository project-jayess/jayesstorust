import { join } from "jayess:array";
import { tarDirectoryRuntime } from "../rust/tar-directory-runtime.js";
import { tarDirectoryWrite } from "../rust/tar-directory-write.js";

export function runtimeArchiveDirectory(alias) {
  if (alias === "") { return ""; }
  return join(["\nuse ", alias, " as jayess_cap_std;\n", tarDirectoryWrite, tarDirectoryRuntime, `
pub fn archive_createTarFromDirectorySync(args: Vec<V>) -> V {
    archive_directory_options(args.get(1));
    V::bytes(io_result(tar_pack_tree(text(&args[0])), "archive.createTarFromDirectorySync"))
}

pub fn archive_extractTarToDirectorySync(args: Vec<V>) -> V {
    archive_directory_options(args.get(2));
    let count = io_result(tar_unpack_tree(&borrow_bytes(&args[0]), text(&args[1])), "archive.extractTarToDirectorySync");
    V::Number(count as f64)
}

fn archive_directory_options(value: Option<&V>) {
    if !matches!(value, None | Some(V::Null)) { fault("Archive directory options require null"); }
}

deferred_archive! {
    archive_createTarFromDirectory => archive_createTarFromDirectorySync,
    archive_extractTarToDirectory => archive_extractTarToDirectorySync,
}
`], "");
}
