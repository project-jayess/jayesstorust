import { emitThrow } from "./emit-exceptions.js";
import { emitJson } from "./emit-json.js";
import { emitJsonAccess } from "./emit-json-access.js";
import { emitAggregate, readStoredField } from "./emit-object.js";
import { quotedString } from "./value-types.js";

const asJson = (code, type) => type === "jsonValue" ? code : emitJsonAccess("json.parse", [emitJson(code, type)]);
const schema = (code) => `std::rc::Rc::new(crate::Schema::${code})`;

export function emitValidate(operation, [first, second], [firstType, secondType]) {
  const name = operation.slice("validate.".length);
  switch (name) {
    case "nullable": return schema(`Nullable(${first})`);
    case "optional": return schema(`Optional(${first})`);
    case "arrayOf": return schema(`Array(${first})`);
    case "oneOf": return `{
      let choices = ${asJson(first, firstType)};
      let crate::JayessJson::Array(items) = choices.as_ref() else {
        ${emitThrow('"jayess:validate oneOf requires an array"')}
      };
      ${schema("OneOf(items.clone())")}
    }`;
    case "objectOf":
    case "strictObjectOf":
    case "config": {
      const fields = firstType.fields.map(([key, type], index) =>
        `(${quotedString(key)}.to_owned(), ${readStoredField("shape", { index, type })})`);
      return `{ let shape = ${first}; ${schema(`Object(vec![${fields.join(", ")}], ${name !== "objectOf"})`)} }`;
    }
    case "validate":
    case "assertValid": {
      const outcome = name === "validate" ? emitAggregate(["errors.is_empty()", "value", "std::rc::Rc::new(errors)"])
        : `if let Some(error) = errors.first() { ${emitThrow('format!("jayess:validate: {}", error)')} } value`;
      return `{
        let (schema, value) = (${first}, ${second});
        let json = ${asJson("value.clone()", secondType)};
        let mut errors = Vec::new();
        crate::validate_schema(&schema, &json, "$", &mut errors);
        ${outcome}
      }`;
    }
    default: return schema(`Kind(${quotedString(name)})`);
  }
}
