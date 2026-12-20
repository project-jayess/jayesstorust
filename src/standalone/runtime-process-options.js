export const runtimeProcessOptions = `
#[derive(Default)]
struct ProcessControls {
    timeout: Option<std::time::Duration>,
    token: Option<JayessControlToken>,
}

fn process_controls(fields: &BTreeMap<String, V>, operation: &str) -> ProcessControls {
    let timeout = fields.get("timeoutMillis").map(|value|
        subprocess_duration(number(value)).unwrap_or_else(|message| fault(message)));
    let token = fields.get("cancellationToken").map(|value| cancellation_token(value, operation).clone());
    ProcessControls { timeout, token }
}

fn process_arguments(value: &V) -> Vec<String> {
    with_items(value, |items| items.iter().map(|item| text(item).to_owned()).collect())
}

fn process_command(args: &[V]) -> Command {
    let mut command = Command::new(text(&args[0]));
    command.args(process_arguments(&args[1]));
    command
}

fn process_options(command: &mut Command, value: Option<&V>, operation: &str) -> (Option<Vec<u8>>, ProcessControls) {
    let Some(value) = value else { return (None, ProcessControls::default()); };
    let V::Record(fields) = value else { fault("Subprocess options require a fixed object"); };
    let fields = fields.borrow();
    for (name, value) in fields.iter() {
        match name.as_str() {
            "cwd" => { command.current_dir(text(value)); }
            "env" => {
                let V::Record(environment) = value else { fault("Subprocess env requires a fixed object"); };
                for (key, value) in environment.borrow().iter() {
                    if key.is_empty() || key.contains(['=', '\\0']) { fault("Subprocess env contains an invalid key"); }
                    command.env(key, text(value));
                }
            }
            "stdin" | "stdinBytes" | "timeoutMillis" | "cancellationToken" => (),
            _ => fault(&format!("Invalid subprocess option '{name}'")),
        }
    }
    let input = match (fields.get("stdin"), fields.get("stdinBytes")) {
        (Some(value), None) => Some(text(value).as_bytes().to_vec()),
        (None, Some(value)) => Some(borrow_bytes(value).to_vec()),
        (None, None) => None,
        _ => fault("Subprocess options accept only one of stdin and stdinBytes"),
    };
    (input, process_controls(&fields, operation))
}
`;
