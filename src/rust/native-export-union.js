import { isNullableType, isUnionType, typeName } from "../semantic/value-types.js";
import { emitThrow } from "./emit-exceptions.js";
import { inject } from "./emit-union.js";
import { nativeTag } from "./native-export-tags.js";

export function isNativeExportUnion(type) {
  return isUnionType(isNullableType(type) ? type.inner : type);
}

export function nativeExportUnion(type, source, name, input, layoutMember) {
  const optional = isNullableType(type);
  const { members } = optional ? type.inner : type;
  const layouts = members.map((member, index) => layoutMember(member, input ? `${source}.variant_${index + 1}` : "value", index));
  if (layouts.some((layout) => !layout?.abiType)) return undefined;
  const fields = [["tag", "usize"], ...layouts.map(({ abiType }, index) => [`variant_${index + 1}`, abiType])];
  const tags = [...(optional ? [nativeTag(name, 0, "null")] : []),
    ...members.map((member, index) => nativeTag(name, index + 1, typeName(member)))];
  const declarations = [...layouts.flatMap((layout) => layout.declarations ?? (layout.declaration ? [layout.declaration] : [])),
    { name, fields, tags }];
  if (input) {
    const arms = layouts.map((layout, index) => {
      const value = inject(index, layouts.length, layout.input);
      return `${index + 1} => ${optional ? `Some(${value})` : value},`;
    });
    const invalid = emitThrow('"Invalid shared-library union tag"');
    return { abiType: name, declarations, parameter: `${source}: ${name}`,
      input: `match ${source}.tag { ${optional ? "0 => None," : ""} ${arms.join(" ")} _ => { ${invalid} } }` };
  }

  const arms = layouts.map((layout, index) => {
    const tag = index + 1;
    return `${inject(index, layouts.length, "field")} => {
      let value = field.clone();
      ${name} { tag: ${tag}, variant_${tag}: ${layout.result}, ..Default::default() }
    },`;
  });
  const convert = (value) => `match ${value} { ${arms.join(" ")} }`;
  const result = optional
    ? `match (${source}).as_ref() { Some(active) => ${convert("active")}, None => ${name}::default() }`
    : convert(`&(${source})`);
  const releases = layouts.flatMap((layout, index) => layout.dispose ? [[index + 1, layout.dispose]] : []);
  const dispose = releases.length ? (value) => `match ${value}.tag {
    ${releases.map(([tag, release]) => `${tag} => { ${release(`${value}.variant_${tag}`)} },`).join(" ")}
    _ => {},
  }` : undefined;
  return { abiType: name, declarations, suffix: ` -> ${name}`, result, dispose };
}
