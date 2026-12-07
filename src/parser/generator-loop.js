import { parseFor } from "./control-flow.js";
import { parseGeneratorValue } from "./generator-value.js";
import { splitGeneratorControlValue } from "./generator-value-steps.js";
import { generatorLoopHeader } from "./generator-loop-header.js";

export function parseGeneratorLoop(cursor, { text, offset }, statements, block) {
  const closure = (body) => ({ kind: "closure", parameters: [], offset, body });
  const returning = (value) => ({ kind: "return", value, offset });
  let initializer = [];
  let update;
  let yieldUpdate = false;
  let condition;
  let body;
  if (text === "for") {
    const parsed = parseFor(cursor, block, offset, {
      readCondition: parseGeneratorValue, readHeaderValue: parseGeneratorValue, readIterable: parseGeneratorValue,
    });
    if (parsed.kind === "forEach") {
      const [binding, block] = parsed.body;
      const input = { kind: "identifier", name: "#iteration", offset };
      const iteration = closure([{ ...binding, value: { ...input } }, block]);
      iteration.parameters = [{ pattern: input, rest: false, fallback: null }];
      return splitGeneratorControlValue(parsed.iterable, statements, (iterable, prefix) => {
        const loop = { kind: "generatorForEach", offset, mode: parsed.mode, iterable, iteration };
        return { ...closure([...prefix, returning(loop)]), delegate: true };
      });
    }
    const loop = parsed.body.at(-1);
    initializer = parsed.body.slice(0, -1);
    ({ condition, body } = loop);
    if (loop.update.length) {
      const header = generatorLoopHeader(loop.update, offset);
      update = closure(header.body);
      yieldUpdate = header.suspends;
    }
  } else {
    if (text === "do") {
      body = block();
      cursor.expect("while");
    }
    cursor.expect("(");
    condition = parseGeneratorValue(cursor);
    cursor.expect(")");
    if (text === "do") cursor.expect(";");
    else body = block();
  }
  const yieldCondition = condition.kind === "directYield";
  const resumedTest = yieldCondition && condition.resumed.kind !== "null";
  let test = closure([returning(yieldCondition ? condition.value : condition)]);
  if (resumedTest) {
    const resume = closure([returning(condition.resumed)]);
    const pair = { kind: "array", elements: [condition.value, resume], offset: condition.offset };
    test = closure([...condition.before, returning(pair)]);
  }
  const loop = {
    kind: "generatorLoop", offset, posttest: text === "do", update, yieldCondition, yieldUpdate, resumedTest,
    preparedTest: yieldCondition && condition.prepared, condition: test, iteration: closure(body),
  };
  const entry = generatorLoopHeader(initializer, offset, [returning(loop)]);
  const scope = { kind: "block", offset, body: entry.body };
  return [{ ...closure([...statements, scope]), delegate: true }];
}
