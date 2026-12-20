import { join } from "jayess:array";
import { regexBuilder, regexReplacement } from "../rust/regex-runtime.js";

export const regexPredicate = `
pub fn regex_isRegex(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "regexHandle") }
`;

export function runtimeRegex(alias) {
  const useCrate = alias === "jayess_regex" ? "" : join(["use ::", alias, " as jayess_regex;\n"], "");
  return join([useCrate, regexBuilder, regexReplacement, `
fn regex_payload(value: &V) -> Rc<jayess_regex::Regex> { native_payload(value, "regexHandle") }

pub fn regex_create(args: Vec<V>) -> V {
    let flags = args.get(1).map_or("", text);
    let pattern = build_regex(text(&args[0]), flags).unwrap_or_else(|error| fault(&error));
    V::native_value("regexHandle", pattern)
}

pub fn regex_test(args: Vec<V>) -> V {
    V::Bool(regex_payload(&args[0]).is_match(text(&args[1])))
}

fn regex_captures(capture: jayess_regex::Captures<'_>) -> V {
    V::sequence(capture.iter().map(|part| V::text(part.map_or("", |item| item.as_str()))).collect())
}

pub fn regex_exec(args: Vec<V>) -> V {
    regex_payload(&args[0]).captures(text(&args[1])).map_or(V::Null, regex_captures)
}

pub fn regex_matchAll(args: Vec<V>) -> V {
    V::sequence(regex_payload(&args[0]).captures_iter(text(&args[1])).map(regex_captures).collect())
}

pub fn regex_split(args: Vec<V>) -> V {
    V::sequence(regex_payload(&args[0]).split(text(&args[1])).map(V::text).collect())
}

fn string_replace_regex(pattern: &V, input: &str, replacement: &str, first: bool) -> V {
    let pattern = regex_payload(pattern);
    V::text(replace_regex(&pattern, input, replacement, first))
}

pub fn regex_replaceFirst(args: Vec<V>) -> V {
    string_replace_regex(&args[0], text(&args[1]), text(&args[2]), true)
}

pub fn regex_replaceAll(args: Vec<V>) -> V {
    string_replace_regex(&args[0], text(&args[1]), text(&args[2]), false)
}
`], "");
}

export function runtimeRegexFallback() {
  return `
fn string_replace_regex(_: &V, _: &str, _: &str, _: bool) -> V {
    fault("Expected a string or regular expression")
}
`;
}
