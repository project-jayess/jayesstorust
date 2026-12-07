export const validationRuntime = String.raw`
fn validate_schema(schema: &Schema, value: &JayessJson, path: &str, errors: &mut Vec<std::rc::Rc<str>>) {
  use JayessJson::*;
  let actual = match value {
    Null => "null", Boolean(_) => "boolean", Number(_) => "number",
    Text(_) => "string", Array(_) => "array", Object(_) => "object",
  };
  match (schema, value) {
    (Schema::Kind(expected), _) if *expected == actual => (),
    (Schema::Nullable(_) | Schema::Optional(_), Null) => (),
    (Schema::Nullable(inner) | Schema::Optional(inner), _) => validate_schema(inner, value, path, errors),
    (Schema::Array(inner), Array(items)) => {
      for (index, item) in items.iter().enumerate() {
        validate_schema(inner, item, &format!("{path}[{index}]"), errors);
      }
    }
    (Schema::Object(shape, strict), Object(fields)) => {
      for (key, field) in shape {
        let field_path = format!("{path}.{key}");
        match fields.get(*key) {
          Some(value) => validate_schema(field, value, &field_path, errors),
          None if matches!(field.as_ref(), Schema::Optional(_)) => (),
          None => errors.push(format!("{field_path} is required").into()),
        }
      }
      if *strict {
        for key in fields.keys() {
          if !shape.iter().any(|(name, _)| *name == key) {
            errors.push(format!("{path}.{key} is not allowed").into());
          }
        }
      }
    }
    (Schema::OneOf(choices), _) => {
      if !choices.iter().any(|choice| choice.as_ref() == value) {
        errors.push(format!("{path} must match one of the allowed values").into());
      }
    }
    _ => {
      let expected = match schema {
        Schema::Kind(kind) => kind,
        Schema::Array(_) => "array",
        Schema::Object(..) => "object",
        _ => unreachable!(),
      };
      errors.push(format!("{path} must be {expected}, got {actual}").into());
    }
  }
}
`;
