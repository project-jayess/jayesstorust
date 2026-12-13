import { emitThrow } from "./emit-exceptions.js";
import { emitFilesystemMetadata } from "./emit-filesystem-metadata.js";
import { emitFilesystemPath } from "./emit-filesystem-path.js";
import { emitFilesystemWalk } from "./emit-filesystem-walk.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitFilesystemTree } from "./emit-filesystem-tree.js";
import { emitFilesystemTemp } from "./emit-filesystem-temp.js";
import { emitFilesystemAppend } from "./emit-filesystem-append.js";
import { exclusiveTextFile } from "./exclusive-text-file.js";

export function emitFilesystem(operation, args, diagnostic = operation) {
  const [path, second] = args;
  const complete = (call) => {
    const error = `format!("${diagnostic}: {}", error)`;
    return `(${call}).unwrap_or_else(|error| { ${emitThrow(error)} })`;
  };
  const filename = `&*(${path})`;
  switch (operation) {
    case "fs.tempDirectorySync":
    case "fs.tempFileSync":
      return emitFilesystemTemp(operation, args, complete);
    case "fs.copyRecursiveSync":
    case "fs.removeRecursiveSync":
      return emitFilesystemTree(operation, args, complete);
    case "fs.existsSync":
      return complete(`std::path::Path::new(${filename}).try_exists()`);
    case "fs.readTextSync":
      return `std::rc::Rc::<str>::from(${complete(`std::fs::read_to_string(${filename})`)})`;
    case "fs.readBytesSync":
      return emitBytesValue(complete(`std::fs::read(${filename})`));
    case "fs.writeTextSync":
      return complete(`std::fs::write(${filename}, (${second}).as_bytes())`);
    case "fs.writeNewTextSync":
      return `{ let path = ${path}; let text = ${second};
        ${exclusiveTextFile()}
        let mut file = ${complete(`open_exclusive_text(&path, ${args[2] ?? "false"})`)};
        ${complete("std::io::Write::write_all(&mut file, text.as_bytes())")}; }`;
    case "fs.writeBytesSync":
      return `{ let path = ${path}; let bytes = ${second};
        ${complete("std::fs::write(&*path, bytes.borrow().as_slice())")}; }`;
    case "fs.appendTextSync":
    case "fs.appendBytesSync":
      return emitFilesystemAppend(path, second, operation === "fs.appendBytesSync", complete);
    case "fs.createDirectoriesSync":
      return complete(`std::fs::create_dir_all(${filename})`);
    case "fs.createDirectorySync":
      return complete(`std::fs::create_dir(${filename})`);
    case "fs.listSync":
      return `{
        let entries = ${complete(`std::fs::read_dir(${filename})`)};
        let mut names = Vec::<std::rc::Rc<str>>::new();
        for entry in entries {
          let name = ${complete("entry")}.file_name().into_string().map_err(|_| "directory entry name is not UTF-8");
          names.push(std::rc::Rc::<str>::from(${complete("name")}));
        }
        names.sort_unstable();
        std::rc::Rc::new(names)
      }`;
    case "fs.renameSync":
      return complete(`std::fs::rename(${filename}, &*(${second}))`);
    case "fs.removeSync":
      return complete(`std::fs::remove_file(${filename})`);
    case "fs.statSync":
    case "fs.lstatSync":
      return emitFilesystemMetadata(filename, complete, operation === "fs.lstatSync");
    case "fs.readLinkSync":
      return emitFilesystemPath("read_link", filename, "link target", complete);
    case "fs.realPathSync":
      return emitFilesystemPath("canonicalize", filename, "resolved path", complete);
    case "fs.walkSync":
      return emitFilesystemWalk(path, second, complete);
    case "fs.copySync":
      return `{
        let source = ${path};
        let destination = ${second};
        let bytes = ${complete("std::fs::read(&*source)")};
        ${complete("std::fs::write(&*destination, bytes)")}
      }`;
    default:
      throw new TypeError(`Unsupported filesystem intrinsic: ${operation}`);
  }
}
