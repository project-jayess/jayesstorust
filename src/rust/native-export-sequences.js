import { isNullableType } from "../semantic/value-types.js";
import { itemConversion } from "./native-export-sequence-items.js";
import { disposeNativeValue } from "./native-export-release.js";

export function nativeExportSequence(type, source, input, aggregateItem, depth = 1) {
  const optional = isNullableType(type);
  const sequence = optional ? type.inner : type;
  const mutable = sequence?.kind === "vector";
  if (!mutable && sequence?.kind !== "sequence") return undefined;
  const element = sequence.element;
  const layout = itemConversion(element, input) ?? nestedItem(
    aggregateItem?.(element, depth) ?? nativeExportSequence(element, "item", input, aggregateItem, depth + 1), input);
  if (!layout) return undefined;
  const { label, rust } = layout;
  const base = `Jayess${input ? "" : "Owned"}${label}Sequence${input ? "View" : ""}`;
  const release = `jayess_free_${layout.releaseLabel}_sequence`;
  const declaration = {
    name: base, fields: [["data", `*${input ? "const" : "mut"} ${rust}`], ["length", "usize"]],
    sequence: input ? { input } : { release, releaseItem: layout.releaseItem },
  };
  const abiType = optional ? `JayessOptional${base.slice("Jayess".length)}` : base;
  const sequenceDeclarations = optional
    ? [declaration, { name: abiType, fields: [["present", "u8"], ["value", base]] }]
    : [declaration];
  const declarations = [...layout.declarations, ...sequenceDeclarations];

  const metadata = { label: `${label}Sequence${optional ? "OrNull" : ""}`,
    releaseLabel: `${layout.releaseLabel}_sequence${optional ? "_or_null" : ""}` };

  if (input) {
    const convert = (value) => {
      const items = `unsafe { jayess_copy_sequence(
      ${value}.data, ${value}.length, |item| ${layout.expression}
    ) }`;
      return `std::rc::Rc::new(${mutable ? `std::cell::RefCell::new(${items})` : items})`;
    };
    const value = optional ? `if ${source}.present != 0 { Some(${convert(`${source}.value`)}) } else { None }` : convert(source);
    return { ...metadata, abiType, declarations, parameter: `${source}: ${abiType}`, input: value };
  }

  const convert = (value) => `{
    let (data, length) = jayess_own_sequence((${value})${mutable ? ".borrow()" : ""}.iter()${layout.copy ? ".copied()" : ""}.map(|item| ${layout.expression}));
    ${base} { data, length }
  }`;
  const result = optional ? `match (${source}).as_ref() {
    Some(value) => ${abiType} { present: 1, value: ${convert("value")} },
    None => ${abiType}::default(),
  }` : convert(source);
  return { ...metadata, abiType, declarations, suffix: ` -> ${abiType}`, result,
    dispose: disposeNativeValue(release, optional) };
}

function nestedItem(nested, input) {
  if (!nested) return undefined;
  return {
    label: nested.label, rust: nested.abiType, declarations: nested.declarations,
    expression: input ? nested.input : nested.result, releaseLabel: nested.releaseLabel,
    releaseItem: nested.dispose?.("item"),
  };
}
