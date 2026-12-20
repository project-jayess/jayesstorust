import { join } from "jayess:array";
import { jsonQuote } from "../rust/json-quote.js";
import { jsonValueWriter } from "../rust/json-value-writer.js";

export function runtime_json_serialize() {
  return join([jsonQuote, jsonValueWriter, `
fn json_data(value: &V, message: &str) -> JsonValue {
    use JayessJson as Json;
    let data = match value {
        V::Null => Json::Null,
        V::Bool(value) => Json::Boolean(*value),
        V::Number(value) if value.is_finite() => Json::Number(*value),
        V::Number(_) => fault("JSON cannot serialize a non-finite number"),
        V::Text(value) => Json::Text(value.clone()),
        V::Json(value) => return value.clone(),
        V::Array(..) | V::Sequence(..) => Json::Array(with_items(value, |values| {
            values.iter().map(|value| json_data(value, message)).collect()
        })),
        V::Record(_) | V::Dictionary(_) => Json::Object(with_object_fields(value, |fields|
            fields.iter().map(|(key, value)| (key.clone(), json_data(value, message))).collect()
        )),
        V::Instance(instance) => Json::Object(
            instance.fields.public_values().into_iter().map(|(key, value)| (key, json_data(&value, message))).collect()
        ),
        V::Class(..) | V::Bytes(..) | V::Native(..) | V::Callable(..) | V::Task(..) | V::Cursor(..) |
            V::Thread(..) | V::Channel(..) | V::Cancellation(..) => fault(message),
    };
    Rc::new(data)
}

fn write_json(value: &V, indent: usize) -> V {
    let value = json_data(value, "json.stringify requires a JSON-compatible value");
    let newline = |depth: usize, output: &mut String| {
        if indent == 0 { return; }
        let oversized = "json.stringifyPretty: indentation is too large";
        let spaces = indent.checked_mul(depth).unwrap_or_else(|| fault(oversized));
        output.try_reserve(spaces.saturating_add(1)).unwrap_or_else(|_| fault(oversized));
        output.push('\\n');
        output.extend(std::iter::repeat(' ').take(spaces));
    };
    let prefix = |depth, first: &mut bool, output: &mut String| {
        if !*first { output.push(','); }
        *first = false;
        newline(depth, output);
    };
    let key_prefix = |key: &str, depth, first: &mut bool, output: &mut String| {
        prefix(depth, first, output);
        _jayess_json_quote(key, output);
        output.push(':');
        if indent != 0 { output.push(' '); }
    };
    let close = |delimiter, depth, first: bool, output: &mut String| {
        if !first { newline(depth, output); }
        output.push(delimiter);
    };
    let mut output = String::new();
    _jayess_write_json(&value, 0, &mut output, &_jayess_json_quote, &key_prefix, &prefix, &close);
    V::text(output)
}

pub fn json_stringify(args: Vec<V>) -> V { write_json(&args[0], 0) }

pub fn json_stringifyPretty(args: Vec<V>) -> V {
    let indent = args.get(1).map_or(2.0, number);
    if indent.fract() != 0.0 || indent < 0.0 || indent >= usize::MAX as f64 {
        fault("json.stringifyPretty: expected a nonnegative whole indent in range");
    }
    write_json(&args[0], indent as usize)
}
`], "");
}
