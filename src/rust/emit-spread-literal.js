import { emitAggregate, readField } from "./emit-object.js";

const fieldName = ({ source, slot }) => `_jayess_spread_${source}${slot === undefined ? "" : `_${slot}`}`;

export function emitSpreadLiteral(literal, emit) {
  const { groups, output } = literal.layout;
  const bindings = literal.entries.flatMap(({ value }, source) => {
    const name = fieldName({ source });
    return [
      `let ${name} = ${emit(value, false)};`,
      ...groups[source].filter(({ slot }) => slot !== undefined).map((field) =>
        `let ${fieldName(field)} = ${readField(name, { index: field.slot, type: field.type })};`),
    ];
  });
  return `{ ${bindings.join(" ")} ${emitAggregate(output.map(fieldName))} }`;
}
