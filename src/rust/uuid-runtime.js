export const uuidDependency = {
  name: "uuid", alias: "jayess_uuid", location: { version: "=1.18.1", features: ["v4"] },
};

export function uuidV4Runtime(alias) {
  return `\nfn uuid_random_v4() -> String { ${alias}::Uuid::new_v4().to_string() }\n`;
}

export function uuidShapeRuntime() {
  return `
fn uuid_shape(input: &str) -> bool {
    let mut characters = input.chars();
    (0..36).all(|index| characters.next().is_some_and(|ch| {
        let separator = matches!(index, 8 | 13 | 18 | 23);
        (ch == '-') == separator
    })) && characters.next().is_none()
}
`;
}
