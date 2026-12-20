import { join } from "jayess:array";
import { padText, repeatText } from "../rust/string-sizing-runtime.js";

export function runtime_text() {
  return join([padText, repeatText, `
pub fn string_trim(args: Vec<V>) -> V {
    V::text(text(&args[0]).trim())
}

pub fn string_includes(args: Vec<V>) -> V {
    V::Bool(text(&arg(&args, 0)).contains(text(&arg(&args, 1))))
}

pub fn string_startsWith(args: Vec<V>) -> V {
    V::Bool(text(&arg(&args, 0)).starts_with(text(&arg(&args, 1))))
}

pub fn string_endsWith(args: Vec<V>) -> V {
    V::Bool(text(&arg(&args, 0)).ends_with(text(&arg(&args, 1))))
}

pub fn string_indexOf(args: Vec<V>) -> V {
    let value = arg(&args, 0);
    let value = text(&value);
    let index = value.find(text(&arg(&args, 1))).map(|offset| value[..offset].chars().count());
    V::Number(index.map_or(-1.0, |index| index as f64))
}

pub fn string_toLower(args: Vec<V>) -> V {
    V::text(text(&arg(&args, 0)).to_ascii_lowercase())
}

pub fn string_toUpper(args: Vec<V>) -> V {
    V::text(text(&args[0]).to_ascii_uppercase())
}

pub fn string_split(args: Vec<V>) -> V {
    let value = arg(&args, 0);
    let separator = arg(&args, 1);
    let (value, separator) = (text(&value), text(&separator));
    if separator.is_empty() {
        return V::sequence(value.chars().map(|c| V::text(c.to_string())).collect());
    }
    V::sequence(value.split(separator).map(V::text).collect())
}

pub fn string_slice(args: Vec<V>) -> V {
    let start = whole_index(&arg(&args, 1));
    let count = if args.len() > 2 { whole_index(&args[2]).saturating_sub(start) } else { usize::MAX };
    V::text(text(&arg(&args, 0)).chars().skip(start).take(count).collect::<String>())
}

fn whole_index(value: &V) -> usize {
    let n = number(value);
    if n.fract() != 0.0 { fault("string: expected a finite whole number"); }
    n as usize
}

fn replace_text(args: Vec<V>, first: bool) -> V {
    let (input, replacement) = (text(&args[0]), text(&args[2]));
    let V::Text(needle) = &args[1] else { return string_replace_regex(&args[1], input, replacement, first); };
    if needle.is_empty() { return args[0].clone(); }
    V::text(if first { input.replacen(needle.as_ref(), replacement, 1) } else { input.replace(needle.as_ref(), replacement) })
}

pub fn string_replaceFirst(args: Vec<V>) -> V { replace_text(args, true) }
pub fn string_replaceAll(args: Vec<V>) -> V { replace_text(args, false) }

fn pad_text(args: Vec<V>, before: bool) -> V {
    let V::Text(input) = &args[0] else { fault("Expected a string"); };
    let size = whole_index(&args[1]);
    let fill = args.get(2).map_or(" ", text);
    V::Text(jayess_pad_text(input, size, fill, before).unwrap_or_else(|| fault("string: result is too large")))
}

pub fn string_padStart(args: Vec<V>) -> V { pad_text(args, true) }
pub fn string_padEnd(args: Vec<V>) -> V { pad_text(args, false) }

pub fn string_repeat(args: Vec<V>) -> V {
    let input = text(&args[0]);
    let count = whole_index(&args[1]);
    V::Text(jayess_repeat_text(input, count).unwrap_or_else(|| fault("string: result is too large")))
}

`], "");
}
