import { nativeExportParameter, nativeExportResult } from "./native-export-types.js";
import { isAggregateType, isNullableType } from "../semantic/value-types.js";
import { emitAggregate } from "./emit-object.js";
import { isNativeExportDictionary, nativeExportDictionary } from "./native-export-dictionary.js";
import { isNativeExportUnion, nativeExportUnion } from "./native-export-union.js";

export function isNativeExportAggregate(type) {
  return isAggregateType(type) || (isNullableType(type) && isAggregateType(type.inner));
}

export function nativeExportShape(type, call, exportName, argument) {
  const nameAt = (path) => argument === undefined
    ? (path.length ? `JayessNested_${exportName.length}_${exportName}_${path.join("_")}` : `JayessReturn_${exportName}`)
    : `JayessArgument_${exportName.length}_${exportName}_${[argument, ...path].join("_")}`;
  return shape(type, call, nameAt, argument !== undefined, []);
}

function shape(type, source, nameAt, input, path) {
  if (isNativeExportAggregate(type)) return aggregate(type, source, nameAt, input, path);
  if (isNativeExportUnion(type)) {
    return nativeExportUnion(type, source, nameAt(path), input,
      (member, value, index) => shape(member, value, nameAt, input, [...path, "variant", index]));
  }
  if (isNativeExportDictionary(type)) {
    return nativeExportDictionary(type, source, input,
      (sequence, value) => shape(sequence, value, nameAt, input, path));
  }
  const aggregateItem = (item, depth) => {
    const fixed = isNativeExportAggregate(item) || isNativeExportUnion(item);
    if (!fixed && !isNativeExportDictionary(item)) return undefined;
    const row = shape(item, "item", nameAt, input, [...path, ...Array(depth).fill("item")]);
    return fixed && row ? { ...row, label: `Row_${row.abiType}_`, releaseLabel: `row_${row.abiType}` } : row;
  };
  return input ? nativeExportParameter(type, source, aggregateItem) : nativeExportResult(type, source, aggregateItem, path.length > 0);
}

function aggregate(type, source, nameAt, input, path = []) {
  if (isNullableType(type)) return optionalAggregate(type.inner, source, nameAt, input, path);
  if (!isAggregateType(type) || type.sparse || (input && type.privateFields?.length)) return undefined;
  const fields = type.fields.map(([, element], index) => {
    const value = input ? `${source}.item_${index}` : `elements.${index}`;
    return shape(element, value, nameAt, input, [...path, index]);
  });
  if (fields.some((field) => !field?.abiType)) return undefined;
  const name = nameAt(path);
  if (!fields.length) return emptyAggregate(name, source, input);
  const members = fields.map((field, index) => [`item_${index}`, field.abiType]);
  const layout = {
    abiType: name,
    declarations: [
      ...fields.flatMap((field) => field.declarations ?? (field.declaration ? [field.declaration] : [])),
      { name, fields: members },
    ],
  };
  if (input) return { ...layout, parameter: `${source}: ${name}`, input: emitAggregate(fields.map((field) => field.input)) };
  const values = fields.map((field, index) => `item_${index}: ${field.result}`).join(", ");
  const dispose = fields.some((field) => field.dispose)
    ? (value) => fields.map((field, index) => field.dispose?.(`${value}.item_${index}`)).filter(Boolean).join("\n    ")
    : undefined;
  return {
    ...layout, suffix: ` -> ${name}`, dispose,
    result: `{ let value = &(${source}); let elements = value.borrow(); ${name} { ${values} } }`,
  };
}

function emptyAggregate(name, source, input) {
  const layout = { abiType: name, declarations: [{ name, fields: [["reserved", "u8"]] }] };
  if (input) return { ...layout, parameter: `${source}: ${name}`, input: emitAggregate([]) };
  return { ...layout, suffix: ` -> ${name}`, result: `{ let _ = ${source}; ${name}::default() }` };
}

function optionalAggregate(type, source, nameAt, input, path) {
  const payload = aggregate(type, input ? `${source}.value` : "present", nameAt, input, [...path, "value"]);
  if (!payload) return undefined;
  const name = nameAt(path);
  const layout = {
    abiType: name,
    declarations: [...payload.declarations,
      { name, fields: [["present", "u8"], ["value", payload.abiType]] }],
  };
  if (input) {
    return { ...layout, parameter: `${source}: ${name}`,
      input: `if ${source}.present != 0 { Some(${payload.input}) } else { None }` };
  }
  return {
    ...layout, suffix: ` -> ${name}`,
    dispose: payload.dispose && ((value) => `if ${value}.present != 0 { ${payload.dispose(`${value}.value`)} }`),
    result: `match (${source}).as_ref() {
      Some(present) => ${name} { present: 1, value: ${payload.result} },
      None => ${name}::default(),
    }`,
  };
}
