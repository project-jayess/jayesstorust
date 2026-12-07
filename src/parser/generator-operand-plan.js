import { prepareGeneratorChoice, preparedGeneratorField, resumeGeneratorChoice } from "./generator-choice.js";

export function generatorOperandPlan(cursor, readYield) {
  const before = [];
  let nextBinding = 0;
  let suspension;

  function save(value) {
    const { offset } = value;
    const target = { kind: "identifier", name: `#yield-${suspension.offset}-${nextBinding++}`, offset };
    before.push({ kind: "declaration", target, value, offset, mutable: false });
    return { ...target };
  }

  return {
    readAtom() {
      if (cursor.current.text !== "yield") return undefined;
      if (suspension) cursor.fail("A generator expression currently supports one yield per path");
      suspension = readYield();
      suspension.placeholder = { kind: "null", offset: suspension.offset };
      return suspension.placeholder;
    },
    readAfter(read, preserve) {
      const alreadySuspended = Boolean(suspension);
      const value = read();
      if (!alreadySuspended && suspension) preserve(save);
      return value;
    },
    readBranch(read) {
      if (suspension) return { resumed: read() };
      const start = before.length;
      const resumed = read();
      if (!suspension) return { resumed };
      if (suspension.delegate) cursor.failAt(suspension.offset, "A delegated yield must be the entire return value");
      const branch = { ...suspension, before: before.splice(start).reverse() };
      suspension = undefined;
      return { resumed, suspension: branch };
    },
    choose(operator, test, branches, offset) {
      suspension = { kind: "directYield", offset, prepared: true };
      const plan = save(prepareGeneratorChoice(operator, test, branches, offset));
      suspension.value = preparedGeneratorField(plan, 0);
      return resumeGeneratorChoice(plan);
    },
    finish(resumed) {
      if (!suspension) return resumed;
      const { placeholder, ...site } = suspension;
      if (site.delegate && resumed !== placeholder) {
        cursor.failAt(suspension.offset, "A delegated yield must be the entire return value");
      }
      // As recursive parsing returns, earlier operands are saved after later ones.
      return { ...site, before: before.reverse(), resumed };
    },
  };
}
