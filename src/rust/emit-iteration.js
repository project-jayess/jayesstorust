import { breakLabel } from "../ast/control-labels.js";
import { emitValueIterator } from "./emit-value-iterator.js";

export function emitIteration(statement, indent, { emitExpression, emitStatements }) {
  const iterator = "_jayess_iterable";
  const item = "_jayess_iteration_item";
  const value = `_jayess_iteration_value_${statement.offset}`;
  const inner = indent + "    ";
  const source = emitExpression(statement.iterable, false);
  const { iteration } = statement;
  const length = iteration.types?.length ?? iteration.keys?.length;
  if (length === 0) return `{ let _ = ${source}; }`;

  const loop = iteration.kind === "asyncIterator"
    ? `while let Some(${item}) = crate::jayess_async_iterator_pull(${iterator}.clone()).await`
    : `for ${item} in ${emitValueIterator(iterator, iteration, statement.value.type)}`;

  const body = emitStatements(statement.body, inner + "    ");
  return `{
${inner}let ${iterator} = ${source};
${inner}${breakLabel(statement)}: ${loop} {
${inner}    let ${value} = ${item};
${body}${inner}}
${indent}}`;
}
