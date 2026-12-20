export function runtimeConsole() {
  return `
pub fn console_print(args: Vec<V>) -> V {
    println!("{}", scalar(&args[0]));
    V::Null
}

pub fn console_error(args: Vec<V>) -> V {
    eprintln!("{}", scalar(&args[0]));
    V::Null
}

fn console_write_text(value: &V) {
    let mut output = std::io::stdout().lock();
    io_result(output.write_all(text(value).as_bytes()).and_then(|_| output.flush()), "console.write");
}

pub fn console_write(args: Vec<V>) -> V {
    console_write_text(&args[0]);
    V::Null
}

pub fn console_writeLine(args: Vec<V>) -> V {
    println!("{}", text(&args[0]));
    V::Null
}

pub fn console_readStdin(_: Vec<V>) -> V {
    let mut text = String::new();
    io_result(std::io::Read::read_to_string(&mut std::io::stdin().lock(), &mut text), "console.readStdin");
    V::text(text)
}

fn console_line() -> V {
    let mut text = String::new();
    if io_result(std::io::stdin().read_line(&mut text), "console.readLine") == 0 { return V::Null; }
    if text.ends_with('\\n') {
        text.pop();
        if text.ends_with('\\r') { text.pop(); }
    }
    V::text(text)
}

pub fn console_readLine(_: Vec<V>) -> V { console_line() }

pub fn console_prompt(args: Vec<V>) -> V {
    console_write_text(&args[0]);
    console_line()
}
`;
}
