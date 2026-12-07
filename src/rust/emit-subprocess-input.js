export function emitSubprocessInput(optionsType) {
  const position = optionsType?.fields.findIndex(([name]) => name === "stdin" || name === "stdinBytes") ?? -1;
  if (position < 0) return undefined;
  const field = `options.borrow().${position}`;
  return optionsType.fields[position][0] === "stdin"
    ? `${field}.as_bytes().to_vec()` : `${field}.borrow().clone()`;
}

export const startInputWriter = `std::thread::Builder::new().spawn(move || {
  match std::io::Write::write_all(&mut stdin, &input) {
    Err(error) if error.kind() == std::io::ErrorKind::BrokenPipe => Ok(()),
    result => result,
  }
})`;

export function emitSubprocessOutput(input, complete) {
  if (input === undefined) return complete("command.output()");
  return `{
    let input = ${input};
    let mut child = ${complete(`command.stdin(std::process::Stdio::piped())
      .stdout(std::process::Stdio::piped()).stderr(std::process::Stdio::piped()).spawn()`)};
    let mut stdin = child.stdin.take().expect("piped subprocess stdin");
    let writer = ${startInputWriter};
    let writer = ${complete(`writer.inspect_err(|_| {
      let _ = child.kill();
      let _ = child.wait();
    })`)};
    let output = ${complete("child.wait_with_output()")};
    let written = writer.join().unwrap_or_else(|panic| std::panic::resume_unwind(panic));
    ${complete("written")};
    output
  }`;
}
