import { join } from "jayess:array";
import { tempPathRuntime } from "../rust/filesystem-temp-runtime.js";

export function tempFilesystemRuntime() {
  return join([tempPathRuntime(), `
fn temp_path_arguments(args: &[V]) -> (&str, &str) {
    (text(&args[0]), args.get(1).map_or("", text))
}

fn filesystem_temp(args: &[V], directory: bool, name: &str) -> V {
    let (prefix, suffix) = temp_path_arguments(args);
    V::Text(io_result(create_temp_path(prefix, suffix, directory), name).into())
}

macro_rules! temp_path_intrinsic {
    ($sync:ident, $task:ident, $worker:ident, $name:ident, $directory:expr) => {
        pub fn $sync(args: Vec<V>) -> V {
            filesystem_temp(&args, $directory, concat!("fs.", stringify!($name), "Sync"))
        }

        pub fn $task(args: Vec<V>) -> V {
            captured_task(args, |args| async move {
                filesystem_temp(&args, $directory, concat!("fs.", stringify!($name)))
            })
        }

        pub fn $worker(args: Vec<V>) -> V {
            let (prefix, suffix) = temp_path_arguments(&args);
            let (prefix, suffix) = (prefix.to_owned(), suffix.to_owned());
            filesystem_worker(concat!("fs.", stringify!($name)), move || {
                create_temp_path(&prefix, &suffix, $directory).map(WorkerValue::Text)
            })
        }
    };
}

temp_path_intrinsic!(fs_tempFileSync, fs_tempFile, background_fs_tempFile, tempFile, false);
temp_path_intrinsic!(fs_tempDirectorySync, fs_tempDirectory, background_fs_tempDirectory, tempDirectory, true);
`], "");
}
