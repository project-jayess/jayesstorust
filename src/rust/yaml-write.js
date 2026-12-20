export const yamlWrite = `
  fn write_json(value: &Json, output: &mut String) {
    let comma = |_, first: &mut bool, output: &mut String| {
      if !*first { output.push(','); }
      *first = false;
    };
    let field = |key: &str, depth, first: &mut bool, output: &mut String| {
      comma(depth, first, output);
      _jayess_json_quote(key, output);
      output.push(':');
    };
    let close = |delimiter, _, _, output: &mut String| output.push(delimiter);
    _jayess_write_json(value, 0, output, &_jayess_json_quote, &field, &comma, &close);
  }

  fn write_field(output: &mut String, key: &str, value: &Json, indent: &str) -> Result<(), &'static str> {
    if key.is_empty() { return Err("empty mapping key"); }
    output.push_str(indent);
    _jayess_json_quote(key, output);
    output.push(':');
    if let Json::Object(fields) = value {
      if !indent.is_empty() { return Err("nested sections are unsupported"); }
      output.push('\\n');
      for (key, value) in fields { write_field(output, key, value, "  ")?; }
    } else {
      if matches!(value, Json::Array(items) if items.iter().any(|item|
        matches!(item.as_ref(), Json::Array(_) | Json::Object(_)))) {
        return Err("inline arrays require scalar items");
      }
      output.push(' ');
      write_json(value, output);
      output.push('\\n');
    }
    Ok(())
  }

  pub(super) fn format(value: &Json) -> Result<String, &'static str> {
    let Json::Object(fields) = value else { return Err("expected a configuration object"); };
    let mut output = String::new();
    for (key, value) in fields { write_field(&mut output, key, value, "")?; }
    Ok(output)
  }
`;
