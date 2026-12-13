import { join, mutable, push } from "jayess:array";
import { filePathOperations } from "./file-path-operations.js";

function pathRequests() {
  return `
#[derive(Clone, Copy)]
enum FilePathOperation {
    Exists, CreateDirectory, CreateDirectories, List, Stat, LinkStat, RealPath, ReadLink, Rename, Copy, Remove,
    Walk, CopyTree, RemoveTree,
}

impl FilePathOperation {
    fn run(self, path: &str, second: &str) -> io::Result<WorkerValue> {
        let result = match self {
            Self::Exists => return std::path::Path::new(path).try_exists().map(WorkerValue::Bool),
            Self::CreateDirectory => fs::create_dir(path),
            Self::CreateDirectories => fs::create_dir_all(path),
            Self::Remove => fs::remove_file(path),
            Self::Rename => fs::rename(path, second),
            Self::Copy => fs::read(path).and_then(|bytes| fs::write(second, bytes)),
            Self::CopyTree => copy_file_tree(path, second),
            Self::RemoveTree => return remove_file_tree(path).map(WorkerValue::Number),
            Self::Walk => return file_walk(path),
            Self::Stat => return file_metadata(path, true),
            Self::LinkStat => return file_metadata(path, false),
            Self::List => return file_list(path),
            Self::RealPath => return file_path_text(fs::canonicalize(path)?.into_os_string()),
            Self::ReadLink => return file_path_text(fs::read_link(path)?.into_os_string()),
        };
        result.map(|()| WorkerValue::Null)
    }
}

fn file_path_arguments<'a>(args: &'a [V], paths: usize, name: &str) -> (&'a str, &'a str) {
    if let Some(options) = args.get(paths) {
        if !matches!(options, V::Record(record) if record.keys.is_empty()) {
            fault(&format!("{name}: expected an empty options record"));
        }
    }
    (text(&args[0]), if paths == 2 { text(&args[1]) } else { "" })
}

fn file_path_sync(args: &[V], request: FilePathOperation, paths: usize, name: &str) -> V {
    let (first, second) = file_path_arguments(args, paths, name);
    io_result(request.run(first, second), name).restore()
}

fn file_path_task(args: Vec<V>, request: FilePathOperation, paths: usize, name: &'static str) -> V {
    captured_task(args, move |args| async move { file_path_sync(&args, request, paths, name) })
}

fn file_path_background(args: Vec<V>, request: FilePathOperation, paths: usize, name: &'static str) -> V {
    let (first, second) = file_path_arguments(&args, paths, name);
    let (first, second) = (first.to_owned(), second.to_owned());
    filesystem_worker(name, move || request.run(&first, &second))
}

macro_rules! file_path_intrinsic {
    ($sync:ident, $task:ident, $worker:ident, $name:ident, $operation:ident, $paths:expr) => {
        pub fn $sync(args: Vec<V>) -> V {
            file_path_sync(&args, FilePathOperation::$operation, $paths, concat!("fs.", stringify!($name), "Sync"))
        }
        pub fn $task(args: Vec<V>) -> V {
            file_path_task(args, FilePathOperation::$operation, $paths, concat!("fs.", stringify!($name)))
        }
        pub fn $worker(args: Vec<V>) -> V {
            file_path_background(args, FilePathOperation::$operation, $paths, concat!("fs.", stringify!($name)))
        }
    };
}
`;
}

export function runtime_file_paths() {
  const parts = mutable([pathRequests()]);
  for (const operation of filePathOperations()) {
    const name = operation.name;
    push(parts, join(["file_path_intrinsic!(fs_", name, "Sync, fs_", name, ", background_fs_", name, ", ",
      name, ", ", operation.operation, ", ", operation.paths, ");\n"], ""));
  }
  return join(parts, "");
}
