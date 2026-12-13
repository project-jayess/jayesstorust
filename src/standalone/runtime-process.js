export function runtime_process() {
  return `
use std::process::{Command, Stdio};

pub fn console_print(args: Vec<V>) -> V {
    println!("{}", scalar(&arg(&args, 0)));
    V::Null
}

pub fn console_error(args: Vec<V>) -> V {
    eprintln!("{}", scalar(&arg(&args, 0)));
    V::Null
}

pub fn subprocess_runSync(args: Vec<V>) -> V {
    let executable = arg(&args, 0);
    let argv = arg(&args, 1);
    let arguments = with_items(&argv, |items| items.iter().map(|item| text(item).to_owned()).collect::<Vec<_>>());
    let output = io_result(Command::new(text(&executable)).args(arguments)
        .stdin(Stdio::null()).output(), "runSync");
    let stdout = String::from_utf8(output.stdout).unwrap_or_else(|_| fault("Invalid UTF-8 stdout"));
    let stderr = String::from_utf8(output.stderr).unwrap_or_else(|_| fault("Invalid UTF-8 stderr"));
    V::record(vec![
        ("exitCode", output.status.code().map(|code| V::Number(f64::from(code))).unwrap_or(V::Null)),
        ("stdout", V::text(stdout)),
        ("stderr", V::text(stderr)),
        ("killed", V::Bool(false)),
        ("timedOut", V::Bool(false)),
    ])
}
`;
}
