export function runtime_filesystem() {
  return `
use std::fs;
use std::io::{self, Write};

fn io_result<T>(result: io::Result<T>, operation: &str) -> T {
    result.unwrap_or_else(|error| fault(&format!("{operation}: {error}")))
}

pub fn fs_readTextSync(args: Vec<V>) -> V {
    V::text(io_result(fs::read_to_string(text(&arg(&args, 0))), "readTextSync"))
}

pub fn fs_createDirectoriesSync(args: Vec<V>) -> V {
    io_result(fs::create_dir_all(text(&arg(&args, 0))), "createDirectoriesSync");
    V::Null
}

pub fn fs_writeNewTextSync(args: Vec<V>) -> V {
    let path = arg(&args, 0);
    let file = fs::OpenOptions::new().write(true).create_new(true).open(text(&path));
    let mut file = io_result(file, "writeNewTextSync");
    io_result(file.write_all(text(&arg(&args, 1)).as_bytes()), "writeNewTextSync");
    V::Null
}

pub fn stream_copySync(args: Vec<V>) -> V {
    let source = arg(&args, 0);
    let destination = arg(&args, 1);
    let preserve_permissions = match args.get(2) {
        None => false,
        Some(V::Bool(value)) => *value,
        _ => fault("copySync: expected a boolean permission option"),
    };
    io_result(copy_stream_file(text(&source), text(&destination), preserve_permissions), "copySync");
    V::Null
}

fn metadata(path: &str, follow: bool) -> V {
    let result = if follow { fs::metadata(path) } else { fs::symlink_metadata(path) };
    let data = match result {
        Ok(data) => Some(data),
        Err(error) if error.kind() == io::ErrorKind::NotFound => None,
        Err(error) => fault(&format!("Cannot read metadata for {path}: {error}")),
    };
    let mut fields = vec![
        ("exists", V::Bool(data.is_some())),
        ("isFile", V::Bool(data.as_ref().is_some_and(|item| item.is_file()))),
        ("isDirectory", V::Bool(data.as_ref().is_some_and(|item| item.is_dir()))),
        ("size", V::Number(data.as_ref().filter(|item| item.is_file()).map_or(0, |item| item.len()) as f64)),
    ];
    if !follow {
        fields.push(("isSymbolicLink", V::Bool(data.is_some_and(|item| item.file_type().is_symlink()))));
    }
    V::record(fields)
}

pub fn fs_statSync(args: Vec<V>) -> V {
    metadata(text(&arg(&args, 0)), true)
}

pub fn fs_lstatSync(args: Vec<V>) -> V {
    metadata(text(&arg(&args, 0)), false)
}

pub fn fs_realPathSync(args: Vec<V>) -> V {
    path_value(&io_result(fs::canonicalize(text(&arg(&args, 0))), "realPathSync"))
}

pub fn fs_listSync(args: Vec<V>) -> V {
    let mut names = io_result(fs::read_dir(text(&arg(&args, 0))), "listSync")
        .map(|entry| io_result(entry, "listSync").file_name())
        .collect::<Vec<_>>();
    names.sort();
    V::array(names.into_iter().map(|name| {
        V::text(name.into_string().unwrap_or_else(|_| fault("Expected a UTF-8 filename")))
    }).collect())
}
`;
}
