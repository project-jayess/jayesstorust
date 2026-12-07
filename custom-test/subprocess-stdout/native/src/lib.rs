use std::io::{self, Write};

pub fn write_raw(bytes: &[u8], stderr: bool) {
    let write = |stream: &mut dyn Write| {
        stream.write_all(bytes).unwrap();
        stream.flush().unwrap();
    };
    if stderr {
        write(&mut io::stderr().lock());
    } else {
        write(&mut io::stdout().lock());
    }
}
