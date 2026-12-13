export function runtime_file_json() {
  return `
fn file_read_json(args: &[V], name: &str) -> V {
    json_parse(vec![file_data_sync(args, FileDataOperation::ReadText, name, false)])
}

fn file_json_args(args: &[V]) -> Vec<V> {
    vec![arg(args, 0), write_json(&args[1], 0)]
}

pub fn fs_readJsonSync(args: Vec<V>) -> V { file_read_json(&args, "fs.readJsonSync") }

pub fn fs_writeJsonSync(args: Vec<V>) -> V {
    file_data_sync(&file_json_args(&args), FileDataOperation::Write, "fs.writeJsonSync", false)
}

pub fn fs_readJson(args: Vec<V>) -> V {
    captured_task(args, |args| async move { file_read_json(&args, "fs.readJson") })
}

pub fn fs_writeJson(args: Vec<V>) -> V {
    captured_task(args, |args| async move {
        file_data_sync(&file_json_args(&args), FileDataOperation::Write, "fs.writeJson", false)
    })
}

pub fn background_fs_readJson(args: Vec<V>) -> V {
    let read = file_data_background(args, FileDataOperation::ReadText, "fs.readJson", false);
    captured_task(vec![read], |args| async move {
        json_parse(vec![await_task(arg(&args, 0), "fs.readJson").await])
    })
}

pub fn background_fs_writeJson(args: Vec<V>) -> V {
    file_data_background(file_json_args(&args), FileDataOperation::Write, "fs.writeJson", false)
}
`;
}
