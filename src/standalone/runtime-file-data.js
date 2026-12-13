export function runtime_file_data() {
  return `
#[derive(Clone, Copy)]
enum FileDataOperation { ReadText, ReadBytes, Write, WriteNew(bool), Append }

impl FileDataOperation {
    fn run(self, path: &str, bytes: &[u8]) -> io::Result<WorkerValue> {
        match self {
            Self::ReadText => fs::read_to_string(path).map(WorkerValue::Text),
            Self::ReadBytes => fs::read(path).map(WorkerValue::Bytes),
            Self::Write => fs::write(path, bytes).map(|()| WorkerValue::Null),
            Self::WriteNew(executable) => {
                open_exclusive_text(path, executable)?.write_all(bytes)?;
                Ok(WorkerValue::Null)
            }
            Self::Append => {
                fs::OpenOptions::new().create(true).append(true).open(path)?.write_all(bytes)?;
                Ok(WorkerValue::Null)
            }
        }
    }
}

fn with_file_data<T>(value: Option<&V>, binary: bool, read: impl FnOnce(&[u8]) -> T) -> T {
    match (value, binary) {
        (Some(value), true) => read(&borrow_bytes(value)),
        (Some(value), false) => read(text(value).as_bytes()),
        (None, _) => read(&[]),
    }
}

fn file_data_sync(args: &[V], operation: FileDataOperation, name: &str, binary: bool) -> V {
    let path = text(&args[0]);
    let result = with_file_data(args.get(1), binary, |bytes| operation.run(path, bytes));
    io_result(result, name).restore()
}

fn file_data_task(args: Vec<V>, operation: FileDataOperation, name: &'static str, binary: bool) -> V {
    captured_task(args, move |args| async move { file_data_sync(&args, operation, name, binary) })
}

fn file_data_background(args: Vec<V>, operation: FileDataOperation, name: &'static str, binary: bool) -> V {
    let path = text(&args[0]).to_owned();
    let bytes = with_file_data(args.get(1), binary, <[u8]>::to_vec);
    filesystem_worker(name, move || operation.run(&path, &bytes))
}

macro_rules! file_data_intrinsic {
    ($sync:ident, $task:ident, $worker:ident, $name:ident, $operation:ident, $binary:expr) => {
        pub fn $sync(args: Vec<V>) -> V {
            file_data_sync(&args, FileDataOperation::$operation, concat!("fs.", stringify!($name), "Sync"), $binary)
        }
        pub fn $task(args: Vec<V>) -> V {
            file_data_task(args, FileDataOperation::$operation, concat!("fs.", stringify!($name)), $binary)
        }
        pub fn $worker(args: Vec<V>) -> V {
            file_data_background(args, FileDataOperation::$operation, concat!("fs.", stringify!($name)), $binary)
        }
    };
}

file_data_intrinsic!(fs_readTextSync, fs_readText, background_fs_readText, readText, ReadText, false);
file_data_intrinsic!(fs_readBytesSync, fs_readBytes, background_fs_readBytes, readBytes, ReadBytes, true);
file_data_intrinsic!(fs_writeTextSync, fs_writeText, background_fs_writeText, writeText, Write, false);
file_data_intrinsic!(fs_writeBytesSync, fs_writeBytes, background_fs_writeBytes, writeBytes, Write, true);
file_data_intrinsic!(fs_appendTextSync, fs_appendText, background_fs_appendText, appendText, Append, false);
file_data_intrinsic!(fs_appendBytesSync, fs_appendBytes, background_fs_appendBytes, appendBytes, Append, true);

fn exclusive_write_operation(args: &[V]) -> FileDataOperation {
    let executable = match args.get(2) {
        None => false,
        Some(V::Bool(value)) => *value,
        _ => fault("writeNewText: expected a boolean executable option"),
    };
    FileDataOperation::WriteNew(executable)
}

pub fn fs_writeNewTextSync(args: Vec<V>) -> V {
    file_data_sync(&args, exclusive_write_operation(&args), "fs.writeNewTextSync", false)
}

pub fn fs_writeNewText(args: Vec<V>) -> V {
    let operation = exclusive_write_operation(&args);
    file_data_task(args, operation, "fs.writeNewText", false)
}

pub fn background_fs_writeNewText(args: Vec<V>) -> V {
    let operation = exclusive_write_operation(&args);
    file_data_background(args, operation, "fs.writeNewText", false)
}
`;
}
