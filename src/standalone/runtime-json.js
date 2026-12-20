export function runtime_json() {
  return `
fn json_ref(value: &V) -> &JayessJson {
    match value { V::Json(value) => value, _ => fault("Expected a JSON value") }
}

pub fn json_isJsonValue(args: Vec<V>) -> V { V::Bool(matches!(args[0], V::Json(_))) }

pub fn json_parse(args: Vec<V>) -> V {
    let input = arg(&args, 0);
    let value = _jayess_read_json(text(&input), true).unwrap_or_else(|(message, offset)| {
        fault(&format!("json.parse: {message} at byte {}", offset + 1))
    });
    V::Json(Rc::new(value))
}

pub fn json_kind(args: Vec<V>) -> V {
    V::text(match json_ref(&arg(&args, 0)) {
        JayessJson::Null => "null",
        JayessJson::Boolean(_) => "boolean",
        JayessJson::Number(_) => "number",
        JayessJson::Text(_) => "string",
        JayessJson::Array(_) => "array",
        JayessJson::Object(_) => "object",
    })
}

pub fn json_get(args: Vec<V>) -> V {
    match json_ref(&arg(&args, 0)) {
        JayessJson::Object(fields) => fields.get(text(&arg(&args, 1))).cloned().map(V::Json).unwrap_or(V::Null),
        _ => V::Null,
    }
}

pub fn json_at(args: Vec<V>) -> V {
    match json_ref(&args[0]) {
        JayessJson::Array(values) => index(&args[1]).and_then(|i| values.get(i).cloned()).map(V::Json).unwrap_or(V::Null),
        _ => V::Null,
    }
}

pub fn json_asString(args: Vec<V>) -> V {
    match json_ref(&arg(&args, 0)) {
        JayessJson::Text(value) => V::Text(value.clone()),
        _ => V::Null,
    }
}

pub fn json_asNumber(args: Vec<V>) -> V {
    match json_ref(&arg(&args, 0)) {
        JayessJson::Number(value) => V::Number(*value),
        _ => V::Null,
    }
}

pub fn json_asBoolean(args: Vec<V>) -> V {
    match json_ref(&arg(&args, 0)) {
        JayessJson::Boolean(value) => V::Bool(*value),
        _ => V::Null,
    }
}

pub fn json_items(args: Vec<V>) -> V {
    match json_ref(&arg(&args, 0)) {
        JayessJson::Array(items) => V::sequence(items.iter().cloned().map(V::Json).collect()),
        _ => V::sequence(Vec::new()),
    }
}

pub fn json_keys(args: Vec<V>) -> V {
    match json_ref(&arg(&args, 0)) {
        JayessJson::Object(fields) => V::sequence(fields.keys().map(V::text).collect()),
        _ => V::sequence(Vec::new()),
    }
}
`;
}
