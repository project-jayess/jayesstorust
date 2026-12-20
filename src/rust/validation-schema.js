export const validationSchema = `
type ValidationSchema = std::rc::Rc<Schema>;

enum Schema {
  Kind(&'static str),
  Nullable(ValidationSchema),
  Optional(ValidationSchema),
  Array(ValidationSchema),
  Object(Vec<(String, ValidationSchema)>, bool),
  OneOf(Vec<JsonValue>),
}
`;
