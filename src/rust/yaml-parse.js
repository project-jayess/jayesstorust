export const yamlParse = String.raw`
  use crate::{JayessJson as Json, JsonValue};
  use std::{collections::BTreeMap, rc::Rc};

  fn separators(text: &str, delimiter: char) -> impl Iterator<Item = usize> + '_ {
    let mut quoted = false;
    let mut escaped = false;
    text.char_indices().filter_map(move |(index, ch)| {
      if escaped { escaped = false; }
      else if quoted && ch == '\\' { escaped = true; }
      else if ch == '"' { quoted = !quoted; }
      else if !quoted && ch == delimiter { return Some(index); }
      None
    })
  }

  fn quoted(text: &str) -> Result<Rc<str>, &'static str> {
    match crate::_jayess_read_json(text, true) {
      Ok(Json::Text(value)) => Ok(value),
      _ => Err("invalid quoted string"),
    }
  }

  fn scalar(text: &str) -> Result<JsonValue, &'static str> {
    let value = match text {
      "true" => Json::Boolean(true),
      "false" => Json::Boolean(false),
      "null" => Json::Null,
      text if text.starts_with('"') => Json::Text(quoted(text)?),
      text if text.starts_with(['[', '{', '&', '*', '!', '|', '>']) || text.is_empty() =>
        return Err("unsupported or empty scalar"),
      text => match text.parse::<f64>() {
        Ok(number) if number.is_finite() => Json::Number(number),
        _ => Json::Text(text.into()),
      },
    };
    Ok(Rc::new(value))
  }

  fn value(text: &str) -> Result<JsonValue, &'static str> {
    let Some(array) = text.strip_prefix('[') else { return scalar(text); };
    let inner = array.strip_suffix(']').ok_or("unclosed inline array")?.trim();
    let mut items = Vec::new();
    if !inner.is_empty() {
      let mut start = 0;
      for end in separators(inner, ',').chain(std::iter::once(inner.len())) {
        items.push(scalar(inner[start..end].trim())?);
        start = end + 1;
      }
    }
    Ok(Rc::new(Json::Array(items)))
  }

  fn parse(text: &str) -> Result<JsonValue, (usize, &'static str)> {
    let mut root = BTreeMap::new();
    let mut section = None::<(String, BTreeMap<String, JsonValue>)>;
    for (index, line) in text.lines().enumerate() {
      let error = |message| (index + 1, message);
      let line = line[..separators(line, '#').next().unwrap_or(line.len())].trim_end();
      if line.is_empty() { continue; }
      let content = line.trim_start_matches(' ');
      let indent = line.len() - content.len();
      if !matches!(indent, 0 | 2) || content.starts_with('\t') { return Err(error("invalid indentation")); }
      let colon = separators(content, ':').next().ok_or_else(|| error("expected a mapping"))?;
      let key = content[..colon].trim();
      let key = if key.starts_with('"') { quoted(key).map_err(error)?.to_string() } else { key.to_owned() };
      if key.is_empty() { return Err(error("empty mapping key")); }
      let raw = content[colon + 1..].trim();
      if indent == 0 {
        if let Some((key, fields)) = section.take() { root.insert(key, Rc::new(Json::Object(fields))); }
        if raw.is_empty() { section = Some((key, BTreeMap::new())); }
        else { root.insert(key, value(raw).map_err(error)?); }
      } else {
        let (_, fields) = section.as_mut().ok_or_else(|| error("expected a parent section"))?;
        fields.insert(key, value(raw).map_err(error)?);
      }
    }
    if let Some((key, fields)) = section { root.insert(key, Rc::new(Json::Object(fields))); }
    Ok(Rc::new(Json::Object(root)))
  }
`;
