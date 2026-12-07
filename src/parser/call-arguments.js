import { saveCallArguments, saveCallTarget } from "./generator-call-operands.js";

export function parseCallArguments(cursor, expression, generator) {
  const argument = () => {
    if (!cursor.consume("...")) return expression(cursor);
    const value = expression(cursor);
    return { kind: "argumentSpread", value, offset: value.offset };
  };
  return cursor.list(")", (_, prior) => generator
    ? generator.readAfter(argument, (save) => saveCallArguments(prior, save)) : argument());
}

export function parseNamedCall(cursor, callee, read, generator, offset) {
  const call = { kind: "call", callee, offset };
  const readArgs = () => parseCallArguments(cursor, read, generator);
  call.args = generator ? generator.readAfter(readArgs, (save) => { call.savedCallee = saveCallTarget(callee, save); })
    : readArgs();
  return call;
}
