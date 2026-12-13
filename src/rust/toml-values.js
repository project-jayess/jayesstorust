export const tomlVersion = "=1.2.3";

export const fromToml = `
fn from_toml(value: jayess_toml::Value) -> Result<JsonValue, &'static str> {
    use jayess_toml::Value;
    use JayessJson as Json;
    Ok(std::rc::Rc::new(match value {
        Value::String(value) => Json::Text(value.into()),
        Value::Boolean(value) => Json::Boolean(value),
        Value::Integer(value) if value.unsigned_abs() <= 9_007_199_254_740_991 => Json::Number(value as f64),
        Value::Float(value) if value.is_finite() => Json::Number(value),
        Value::Integer(_) | Value::Float(_) => return Err("number is outside the supported range"),
        Value::Datetime(_) => return Err("date and time literals are unsupported"),
        Value::Array(values) => Json::Array(values.into_iter().map(from_toml).collect::<Result<_, _>>()?),
        Value::Table(values) => Json::Object(values.into_iter()
            .map(|(key, value)| Ok((key, from_toml(value)?))).collect::<Result<_, _>>()?),
    }))
}
`;

export const toToml = `
fn to_toml(value: &JayessJson) -> Result<jayess_toml::Value, &'static str> {
    use jayess_toml::Value;
    use JayessJson::*;
    Ok(match value {
        Text(value) => Value::String(value.to_string()),
        Boolean(value) => Value::Boolean(*value),
        Number(value) if value.fract() == 0.0 && value.abs() <= 9_007_199_254_740_991.0 => Value::Integer(*value as i64),
        Number(value) if value.is_finite() => Value::Float(*value),
        Number(_) => return Err("non-finite numbers are unsupported"),
        Null => return Err("null has no TOML representation"),
        Array(values) => Value::Array(values.iter().map(|value| to_toml(value)).collect::<Result<_, _>>()?),
        Object(values) => Value::Table(values.iter()
            .map(|(key, value)| Ok((key.clone(), to_toml(value)?))).collect::<Result<_, _>>()?),
    })
}
`;
