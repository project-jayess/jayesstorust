import { push } from "jayess:array";
import { ahead, at, expect, name } from "./cursor.js";
import { parameter, parameterList, readParameters } from "./parameter-list.js";

export function startsArrow(syntax, start = 0) {
  const first = ahead(syntax, start);
  if (first.kind === "word") {
    const arrow = ahead(syntax, start + 1);
    return arrow.kind === "symbol" && arrow.text === "=>";
  }
  if (first.kind !== "symbol" || first.text !== "(") { return false; }
  var depth = 1;
  var distance = start + 1;
  while (depth > 0) {
    const token = ahead(syntax, distance);
    if (token.kind === "end") { return false; }
    if (token.kind === "symbol") {
      if (token.text === "(") { depth = depth + 1; }
      if (token.text === ")") { depth = depth - 1; }
    }
    distance = distance + 1;
  }
  const arrow = ahead(syntax, distance);
  return arrow.kind === "symbol" && arrow.text === "=>";
}

export function readArrowHead(syntax) {
  if (at(syntax, "(")) {
    const parameters = readParameters(syntax);
    expect(syntax, "=>");
    return parameters;
  }
  const parameters = parameterList();
  push(parameters, parameter(name(syntax)));
  expect(syntax, "=>");
  return parameters;
}
