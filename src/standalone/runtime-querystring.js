import { percentDecoding, percentEncoder } from "../rust/percent-codec.js";

export function runtime_querystring() {
  const decode = percentDecoding(true, 'fault("querystring.parse: invalid percent escape");',
    'fault("querystring.parse: invalid UTF-8");');
  return `
pub fn querystring_parse(args: Vec<V>) -> V {
    let input = text(&args[0]);
    let decode = ${decode};
    let mut fields = BTreeMap::new();
    for part in input.strip_prefix('?').unwrap_or(input).split('&').filter(|part| !part.is_empty()) {
        let (key, value) = part.split_once('=').unwrap_or((part, ""));
        fields.insert(decode(key), V::text(decode(value)));
    }
    V::dictionary(fields)
}

pub fn querystring_get(args: Vec<V>) -> V {
    dictionary_fields(&args[0]).borrow().get(text(&args[1])).map_or(V::Null, |value| {
        text(value);
        value.clone()
    })
}

pub fn querystring_has(args: Vec<V>) -> V { object_has(args) }

pub fn querystring_set(args: Vec<V>) -> V {
    let key = text(&args[1]).to_owned();
    let value = V::text(text(&args[2]));
    dictionary_fields(&args[0]).borrow_mut().insert(key, value);
    arg(&args, 0)
}

pub fn querystring_stringify(args: Vec<V>) -> V {
    let encode = ${percentEncoder(true)};
    let mut output = String::new();
    with_object_fields(&args[0], |fields| {
        for (key, value) in fields {
            if !output.is_empty() { output.push('&'); }
            encode(key, &mut output);
            output.push('=');
            encode(text(value), &mut output);
        }
    });
    V::text(output)
}
`;
}
