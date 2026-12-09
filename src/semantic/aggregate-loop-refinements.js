import { broken, loopCanTestFalse } from "./control-flow-effects.js";

export function aggregateLoopRefinements(barriers) {
  const transfers = new WeakMap();
  return {
    track(controls) {
      const breaks = [];
      const tails = [];
      transfers.set(controls.break, breaks);
      transfers.set(controls.continue, tails);
      return {
        onNext: ({ fields }) => tails.push(fields),
        exits(statement, bodyFlow, header) {
          const paths = bodyFlow & broken ? [...breaks] : [];
          const { condition, kind } = statement;
          const alwaysTrue = condition?.kind === "boolean" && condition.value;
          if (loopCanTestFalse(kind, bodyFlow) && !alwaysTrue) {
            if (kind === "doWhile" && !barriers.has(condition) && tails.length) paths.push(...tails);
            else paths.push(header);
          }
          return paths;
        },
      };
    },
    transfer(target, depth, fields) {
      // Cleanup may run between this observation and the transfer.
      transfers.get(target)?.push(target.depth === depth ? fields : new Map());
    },
  };
}
