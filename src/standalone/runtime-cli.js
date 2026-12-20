import { join } from "jayess:array";
import { cliRuntime } from "../rust/cli-runtime.js";

export function runtimeCli() {
  return join([cliRuntime, `
fn cli_parse_arguments(value: &V, skip: usize) -> V {
    let parsed = with_items(value, |items| parse_cli_args(items.iter().skip(skip).map(|item| {
        let V::Text(item) = item else { fault("CLI arguments require strings"); };
        item.clone()
    })));
    V::record(vec![
        ("flags", V::sequence(parsed.flags.into_iter().map(V::Text).collect())),
        ("options", V::dictionary(parsed.options.into_iter().map(|(key, value)| (key.to_string(), V::Text(value))).collect())),
        ("positionals", V::sequence(parsed.positionals.into_iter().map(V::Text).collect())),
    ])
}

pub fn cli_parse(args: Vec<V>) -> V { cli_parse_arguments(&args[0], 0) }
pub fn cli_parseArgv(_args: Vec<V>) -> V { cli_parse_arguments(&process_argv(vec![]), 1) }

pub fn cli_flag(args: Vec<V>) -> V {
    let flags = read(args[0].clone(), V::text("flags"));
    let name = text(&args[1]);
    V::Bool(with_items(&flags, |flags| flags.iter().any(|flag| text(flag) == name)))
}

pub fn cli_option(args: Vec<V>) -> V {
    let options = read(args[0].clone(), V::text("options"));
    let name = text(&args[1]);
    let value = dictionary_fields(&options).borrow().get(name).cloned();
    cli_lookup(value, &args[2])
}

pub fn cli_positional(args: Vec<V>) -> V {
    let positionals = read(args[0].clone(), V::text("positionals"));
    let value = with_items(&positionals, |items| index(&args[1]).and_then(|index| items.get(index)).cloned());
    cli_lookup(value, &args[2])
}

fn cli_lookup(value: Option<V>, fallback: &V) -> V {
    text(fallback);
    let chosen = value.unwrap_or_else(|| fallback.clone());
    text(&chosen);
    chosen
}
`], "");
}
