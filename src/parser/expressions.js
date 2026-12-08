import { parseString } from "./string-literal.js";
import { parseArrowFunction } from "./arrow-function.js";
import { startsAsyncFunction } from "./async-body.js";
import { parseSceneMarkup } from "./scene-markup.js";
import { parseAggregateLiteral } from "./aggregate-literal.js";
import { parseCallArguments, parseNamedCall } from "./call-arguments.js";
import { parseTemplateLiteral, startsTemplate } from "./template-literal.js";
import { instanceFieldReceiver, parseInstanceFieldRead } from "./instance-field-receiver.js";
import { parsePrivateAccess, readPrivateUse } from "./private-member.js";

const precedence = new Map([
  ["??", 1], ["||", 1], ["&&", 2],
  ["==", 3], ["!=", 3], ["===", 3], ["!==", 3],
  ["<", 4], ["<=", 4], [">", 4], [">=", 4],
  ["+", 5], ["-", 5], ["*", 6], ["/", 6], ["%", 6],
  ["**", 7],
]);

const shortCircuit = new Set(["??", "||", "&&"]);

export function parseExpression(cursor, minimum = 1, generator) {
  if (minimum === 1) {
    const arrow = parseArrowFunction(cursor, parseExpression);
    if (arrow) return arrow;
  }
  const parenthesized = cursor.current.text === "(";
  let left = primary(cursor, generator);
  while ((precedence.get(cursor.current.text) ?? 0) >= minimum) {
    const { text: operator, offset } = cursor.advance();
    if (operator === "**" && !parenthesized && (left.kind === "unary" || left.kind === "await")) {
      cursor.failAt(offset, "Parenthesize a unary expression used as an exponentiation base");
    }
    const rightMinimum = precedence.get(operator) + (operator === "**" ? 0 : 1);
    const readRight = () => parseExpression(cursor, rightMinimum, generator);
    let right;
    if (generator && shortCircuit.has(operator)) {
      const branch = generator.readBranch(readRight);
      if (branch.stages.length) {
        left = generator.choose(operator, left, [branch], offset);
        continue;
      }
      right = branch.resumed;
    } else {
      right = generator ? generator.readAfter(readRight, (save) => { left = save(left); }) : readRight();
    }
    left = { kind: "binary", operator, left, right, offset };
  }
  if (minimum === 1 && cursor.current.text === "?") {
    const { offset } = cursor.advance();
    const readBranch = () => generator ? generator.readBranch(() => parseExpression(cursor, 1, generator), true)
      : { resumed: parseExpression(cursor) };
    const yes = readBranch();
    cursor.expect(":");
    const no = readBranch();
    if (yes.terminal || no.terminal || yes.stages?.length || no.stages?.length) {
      return generator.choose("?:", left, [yes, no], offset);
    }
    return { kind: "conditional", condition: left, consequent: yes.resumed, alternate: no.resumed, offset };
  }
  return left;
}

function primary(cursor, generator, allowFirstAtom = true) {
  const { text, offset } = cursor.current;
  if (cursor.consume("await")) return { kind: "await", operand: primary(cursor, generator, false), offset };
  if (text === "+" || text === "-" || text === "!") {
    cursor.advance();
    return { kind: "unary", operator: text, operand: primary(cursor, generator, false), offset };
  }
  let value = (allowFirstAtom ? generator?.readAtom() : undefined) ?? atom(cursor, generator);
  while (cursor.consume("?.")) {
    if (cursor.consume("(")) {
      const read = (input) => parseExpression(input, 1, generator);
      const readArgs = () => parseCallArguments(cursor, read, generator);
      const branch = generator ? generator.readBranch(readArgs) : { resumed: readArgs() };
      value = branch.stages?.length ? generator.choose("?.()", value, [branch], branch.stages[0].offset)
        : { kind: "optionalCall", receiver: value, args: branch.resumed, offset };
    } else {
      let member;
      if (cursor.consume("[")) {
        const readIndex = () => parseExpression(cursor, 1, generator);
        const branch = generator ? generator.readBranch(readIndex) : { resumed: readIndex() };
        cursor.expect("]");
        if (branch.stages?.length) {
          value = generator.choose("?.[]", value, [branch], branch.resumed.offset);
          continue;
        }
        member = { subscript: branch.resumed, offset: branch.resumed.offset };
      } else {
        member = cursor.current.kind === "privateName" ? readPrivateUse(cursor, "read") : cursor.identifier();
      }
      value = { kind: "optionalMember", receiver: value, member, offset };
    }
  }
  if (startsTemplate(cursor.current)) cursor.fail("Tagged template literals are unsupported");
  return value;
}

function atom(cursor, generator) {
  const { current } = cursor;
  const { text, offset } = current;
  const firstExpression = generator ? (input) => parseExpression(input, 1, generator) : parseExpression;
  if (startsTemplate(current)) return parseTemplateLiteral(cursor, firstExpression, generator?.readAfter);
  if (text === "<") return parseSceneMarkup(cursor, firstExpression, generator);
  if (cursor.consume("(")) {
    const expression = firstExpression(cursor);
    cursor.expect(")");
    return expression;
  }
  if (text === "function" || startsAsyncFunction(cursor)) return cursor.closure();
  if (cursor.consume("new")) {
    const callee = cursor.identifier();
    if (cursor.consume(".")) callee.member = cursor.identifier();
    cursor.expect("(", "Class construction requires an argument list");
    return { ...parseNamedCall(cursor, callee, firstExpression, generator, offset), construct: true };
  }
  if (cursor.consume("[")) return parseAggregateLiteral(cursor, offset, false, firstExpression, generator);
  if (cursor.consume("{")) return parseAggregateLiteral(cursor, offset, true, firstExpression, generator);
  if (current.kind === "identifier" || text === "this") {
    if (text === "this" && !cursor.classReceiver) cursor.fail("'this' requires a class receiver");
    let identifier;
    if (text === "this") {
      cursor.advance();
      if (cursor.classReceiver === instanceFieldReceiver) return parseInstanceFieldRead(cursor, offset, firstExpression, generator);
      identifier = { kind: "identifier", name: cursor.classReceiver, sourceName: "this", offset };
    } else identifier = cursor.identifier();
    if (cursor.consume("[")) {
      const { offset: indexOffset } = cursor.current;
      let object = identifier;
      const readIndex = () => firstExpression(cursor);
      const index = generator ? generator.readAfter(readIndex, (save) => { object = save(object); }) : readIndex();
      cursor.expect("]");
      return { kind: "member", object, member: { subscript: index, offset: indexOffset }, offset };
    }
    if (cursor.consume(".")) {
      if (cursor.current.kind === "privateName") return parsePrivateAccess(cursor, identifier, firstExpression, generator, offset);
      identifier.member = cursor.identifier();
      if (!cursor.consume("(")) {
        const member = identifier.member;
        delete identifier.member;
        return { kind: "member", object: identifier, member, offset };
      }
      return parseNamedCall(cursor, identifier, firstExpression, generator, offset);
    }
    if (!cursor.consume("(")) return identifier;
    return parseNamedCall(cursor, identifier, firstExpression, generator, offset);
  }
  if (text === "true" || text === "false") {
    cursor.advance();
    return { kind: "boolean", value: text === "true", offset };
  }
  if (text === "null") {
    cursor.advance();
    return { kind: "null", offset };
  }
  if (current.kind === "string") {
    const value = parseString(text, cursor.fail);
    cursor.advance();
    return { kind: "string", value, offset };
  }
  if (current.kind !== "number") cursor.fail("Expected an expression");
  const value = Number(text);
  if (!Number.isFinite(value)) cursor.fail("Numeric literal is out of range");
  cursor.advance();
  return { kind: "number", value, offset };
}

