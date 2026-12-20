import { join } from "jayess:array";
import { validationSchema } from "../rust/validation-schema.js";
import { validationRuntime } from "../rust/validation-runtime.js";

export function runtimeValidation() {
  return join([validationSchema, validationRuntime, `
fn schema_value(schema: Schema) -> V { V::native_value("validationSchema", schema) }
fn schema_payload(value: &V) -> ValidationSchema { native_payload(value, "validationSchema") }

pub fn validate_isSchema(args: Vec<V>) -> V {
    V::Bool(value_kind(&args[0]) == "validationSchema")
}

pub fn validate_string(_: Vec<V>) -> V { schema_value(Schema::Kind("string")) }
pub fn validate_number(_: Vec<V>) -> V { schema_value(Schema::Kind("number")) }
pub fn validate_boolean(_: Vec<V>) -> V { schema_value(Schema::Kind("boolean")) }
pub fn validate_array(_: Vec<V>) -> V { schema_value(Schema::Kind("array")) }
pub fn validate_object(_: Vec<V>) -> V { schema_value(Schema::Kind("object")) }

pub fn validate_nullable(args: Vec<V>) -> V { schema_value(Schema::Nullable(schema_payload(&args[0]))) }
pub fn validate_optional(args: Vec<V>) -> V { schema_value(Schema::Optional(schema_payload(&args[0]))) }
pub fn validate_arrayOf(args: Vec<V>) -> V { schema_value(Schema::Array(schema_payload(&args[0]))) }

fn schema_object(value: &V, strict: bool) -> V {
    let fields = ordered_record_entries(value).into_iter().map(|(name, value)| {
        (name, schema_payload(&value))
    }).collect();
    schema_value(Schema::Object(fields, strict))
}

pub fn validate_objectOf(args: Vec<V>) -> V { schema_object(&args[0], false) }
pub fn validate_strictObjectOf(args: Vec<V>) -> V { schema_object(&args[0], true) }
pub fn validate_config(args: Vec<V>) -> V { schema_object(&args[0], true) }

pub fn validate_oneOf(args: Vec<V>) -> V {
    let choices = json_data(&args[0], "validate.oneOf requires JSON-compatible choices");
    let JayessJson::Array(items) = choices.as_ref() else { fault("validate.oneOf requires an array"); };
    schema_value(Schema::OneOf(items.clone()))
}

fn schema_errors(schema: &V, value: &V) -> Vec<Rc<str>> {
    let schema = schema_payload(schema);
    let snapshot = json_data(value, "Expected a JSON-compatible validation value");
    let mut errors = Vec::new();
    validate_schema(&schema, &snapshot, "$", &mut errors);
    errors
}

pub fn validate_validate(args: Vec<V>) -> V {
    let errors = schema_errors(&args[0], &args[1]);
    let ok = errors.is_empty();
    V::record(vec![
        ("ok", V::Bool(ok)), ("value", args[1].clone()),
        ("errors", V::sequence(errors.into_iter().map(V::Text).collect())),
    ])
}

pub fn validate_assertValid(args: Vec<V>) -> V {
    if let Some(error) = schema_errors(&args[0], &args[1]).first() {
        fault(&format!("jayess:validate: {error}"));
    }
    args[1].clone()
}
`], "");
}
