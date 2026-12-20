export const xmlDataName = `
  fn valid_name(name: &str) -> bool {
    let mut chars = name.chars();
    chars.next().is_some_and(|ch| ch == '_' || ch.is_ascii_alphabetic()) &&
      chars.all(|ch| matches!(ch, '_' | '-' | '.') || ch.is_ascii_alphanumeric())
  }
`;

export const xmlDataWrite = `
  fn escape(text: &str, attribute: bool, output: &mut String) -> Result<(), &'static str> {
    for ch in text.chars() {
      match ch {
        '&' => output.push_str("&amp;"),
        '<' => output.push_str("&lt;"),
        '>' => output.push_str("&gt;"),
        '"' if attribute => output.push_str("&quot;"),
        '\\t' if attribute => output.push_str("&#9;"),
        '\\n' if attribute => output.push_str("&#10;"),
        '\\r' => output.push_str("&#13;"),
        '\\t' | '\\n' | '\\u{20}'..='\\u{D7FF}' | '\\u{E000}'..='\\u{FFFD}' | '\\u{10000}'..='\\u{10FFFF}' => output.push(ch),
        _ => return Err("invalid XML character"),
      }
    }
    Ok(())
  }

  fn write(node: &Json, output: &mut String, depth: usize) -> Result<(), &'static str> {
    if depth > 128 { return Err("element nesting exceeds 128 levels"); }
    let Json::Object(fields) = node else { return Err("expected a node object"); };
    if let Some(value) = fields.get("text") {
      return match value.as_ref() {
        Json::Text(text) if depth != 0 && fields.len() == 1 => escape(text, false, output),
        _ => Err("invalid text node"),
      };
    }
    let Some(Json::Text(name)) = fields.get("name").map(Rc::as_ref) else { return Err("missing element name"); };
    if !valid_name(name) { return Err("invalid element name"); }
    output.push('<');
    output.push_str(name);
    if let Some(attributes) = fields.get("attributes") {
      let Json::Object(attributes) = attributes.as_ref() else { return Err("expected an attribute object"); };
      for (key, value) in attributes {
        let Json::Text(value) = value.as_ref() else { return Err("expected a string attribute"); };
        if !valid_name(key) || key == "xmlns" { return Err("invalid attribute name"); }
        output.push(' ');
        output.push_str(key);
        output.push_str("=\\"");
        escape(value, true, output)?;
        output.push('"');
      }
    }
    if let Some(children) = fields.get("children") {
      let Json::Array(children) = children.as_ref() else { return Err("expected an array of child nodes"); };
      if !children.is_empty() {
        output.push('>');
        for child in children { write(child, output, depth + 1)?; }
        output.push_str("</");
        output.push_str(name);
        output.push('>');
        return Ok(());
      }
    }
    output.push_str("/>");
    Ok(())
  }

  pub(super) fn format(node: &Json) -> Result<String, &'static str> {
    let mut output = String::new();
    write(node, &mut output, 0)?;
    Ok(output)
  }
`;
