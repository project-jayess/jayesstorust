use std::io::{self, Read, Write};

pub fn sample() {
    io::stdout().write_all(&[255, 0, 19]).unwrap();
    io::stdout().flush().unwrap();
}

pub fn append_input() {
    let mut bytes = Vec::new();
    io::stdin().read_to_end(&mut bytes).unwrap();
    bytes.push(23);
    io::stdout().write_all(&bytes).unwrap();
    io::stdout().flush().unwrap();
}

pub fn invalid_stderr() {
    io::stderr().write_all(&[255]).unwrap();
}

pub fn write_pid(path: &str) {
    std::fs::write(path, std::process::id().to_string()).unwrap();
}
