export function runtimeSceneMarkup() {
  return `
fn plain_scene_markup(value: &NativeValue) -> Option<&str> {
    if value.kind != "markup" { return None; }
    value.payload.downcast_ref::<String>().map(String::as_str)
}

fn append_xml(xml: &mut String, text: &str, attribute: bool) {
    for symbol in text.chars() {
        match symbol {
            '&' => xml.push_str("&amp;"),
            '<' => xml.push_str("&lt;"),
            '>' => xml.push_str("&gt;"),
            '"' => xml.push_str("&quot;"),
            '\\'' => xml.push_str("&apos;"),
            '\\r' if attribute => xml.push_str("&#13;"),
            '\\n' if attribute => xml.push_str("&#10;"),
            '\\t' if attribute => xml.push_str("&#9;"),
            symbol => xml.push(symbol),
        }
    }
}

fn append_child(xml: &mut String, value: &V, allow_text: bool) {
    match value {
        V::Null => {}
        V::Native(value) if value.kind == "markup" => xml.push_str(plain_scene_markup(value).expect("markup payload")),
        V::Array(..) | V::Sequence(_) => with_items(value, |items| {
            for item in items { append_child(xml, item, false); }
        }),
        _ if allow_text => append_xml(xml, &scalar(value), false),
        _ => fault("Markup child collections require child markup or null"),
    }
}

pub fn scene_fragment(children: Vec<V>) -> V {
    let mut xml = String::new();
    for child in &children { append_child(&mut xml, child, true); }
    V::native_value("markup", xml)
}

pub fn scene_component(value: V) -> V {
    if value_kind(&value) != "markup" { fault("JSX components must return markup"); }
    value
}

pub fn scene_element(tag: &str, attributes: Vec<(&str, V)>, children: Vec<V>, empty: bool) -> V {
    let mut xml = String::from("<");
    xml.push_str(tag);
    for (name, value) in attributes {
        xml.push(' ');
        xml.push_str(name);
        xml.push_str("=\\\"");
        match value {
            V::Null => {}
            V::Text(_) | V::Number(_) | V::Bool(_) => append_xml(&mut xml, &scalar(&value), true),
            _ => fault("Markup attributes require scalar values"),
        }
        xml.push('"');
    }
    if empty { xml.push_str("/>"); }
    else {
        xml.push('>');
        for child in &children { append_child(&mut xml, child, true); }
        xml.push_str("</");
        xml.push_str(tag);
        xml.push('>');
    }
    V::native_value("markup", xml)
}
`;
}
