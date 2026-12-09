import { parseFor } from "./control-flow.js";
import { parseGeneratorValue } from "./generator-value.js";
import { splitGeneratorControlValue } from "./generator-value-steps.js";
import { generatorLoopHeader } from "./generator-loop-header.js";
import { prepareGeneratorStages } from "./generator-value-stages.js";
import { generatorStage } from "./generator-stage.js";

export function parseGeneratorLoop(cursor, { text, offset }, statements, block) {
  const closure = (body) => generatorStage(body, offset);
  const returning = (value) => ({ kind: "return", value, offset });
  let initializer = [];
  let update;
  let yieldUpdate = false;
  let condition;
  let body;
  if (text === "for") {
    const parsed = parseFor(cursor, block, offset, {
      readCondition: parseGeneratorValue, readHeaderValue: parseGeneratorValue, readIterable: parseGeneratorValue,
      allowAwait: false,
    });
    if (parsed.kind === "forEach") {
      const [binding, block] = parsed.body;
      const input = { kind: "identifier", name: "#iteration", offset };
      const header = generatorLoopHeader([{ ...binding, value: { ...input } }], offset, cursor.failAt, [block]);
      const iteration = closure(header.body);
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
      const header = generatorLoopHeader(loop.update, offset, cursor.failAt);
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
  const first = condition.stages?.[0];
  const resumedTest = yieldCondition && (condition.resumed?.kind !== "null" || first.prepared || condition.stages.length > 1);
  const test = resumedTest ? prepareGeneratorStages(condition, offset)
    : closure([returning(yieldCondition ? first.value : condition)]);
  const loop = {
    kind: "generatorLoop", offset, posttest: text === "do", update, yieldCondition, yieldUpdate,
    resumedTest, condition: test, iteration: closure(body),
  };
  const entry = generatorLoopHeader(initializer, offset, cursor.failAt, [returning(loop)]);
  const scope = { kind: "block", offset, body: entry.body };
  return [{ ...closure([...statements, scope]), delegate: true }];
}
