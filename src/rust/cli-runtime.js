export const cliRuntime = `
#[derive(Default)]
struct CliArguments {
    flags: Vec<std::rc::Rc<str>>,
    options: std::collections::BTreeMap<std::rc::Rc<str>, std::rc::Rc<str>>,
    positionals: Vec<std::rc::Rc<str>>,
}

fn parse_cli_args(input: impl IntoIterator<Item = std::rc::Rc<str>>) -> CliArguments {
    let mut args = input.into_iter().peekable();
    let mut parsed = CliArguments::default();
    while let Some(arg) = args.next() {
        if arg.as_ref() == "--" {
            parsed.positionals.extend(args);
            break;
        }
        if let Some(name) = arg.strip_prefix("--").filter(|name| !name.is_empty()) {
            if let Some((key, value)) = name.split_once('=') {
                if key.is_empty() { parsed.positionals.push(arg); }
                else { parsed.options.insert(key.into(), value.into()); }
            } else if args.peek().is_some_and(|next| !next.starts_with('-') || next.as_ref() == "-") {
                parsed.options.insert(name.into(), args.next().unwrap());
            } else if !parsed.flags.iter().any(|flag| flag.as_ref() == name) {
                parsed.flags.push(name.into());
            }
        } else if let Some(name) = arg.strip_prefix('-').filter(|name| name.chars().count() == 1) {
            if !parsed.flags.iter().any(|flag| flag.as_ref() == name) {
                parsed.flags.push(name.into());
            }
        } else {
            parsed.positionals.push(arg);
        }
    }
    parsed
}
`;
