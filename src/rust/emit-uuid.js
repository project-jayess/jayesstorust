export function emitUuid(operation, [input]) {
  if (operation === "uuid.v4") {
    return "std::rc::Rc::<str>::from(jayess_uuid::Uuid::new_v4().to_string())";
  }
  if (operation !== "uuid.isUuid") throw new TypeError(`Unsupported UUID intrinsic: ${operation}`);
  return `{
    let input = ${input};
    let mut characters = input.chars();
    (0..36).all(|index| characters.next().is_some_and(|ch| {
      let separator = matches!(index, 8 | 13 | 18 | 23);
      (ch == '-') == separator
    })) && characters.next().is_none()
  }`;
}
