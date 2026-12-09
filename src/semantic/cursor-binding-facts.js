import { cursorCompletionShapes, distinctCompletionShapes, hasCursor } from "./generator-completion-analysis.js";
import { cursorSlotFacts } from "./cursor-slot-facts.js";

const unknownWrites = new Set(["patternAssignment", "try", "switch", "while", "for", "forEach", "doWhile"]);

export function cursorBindingFacts(rootFrame, frame, input) {
  let facts = new Map(input?.bindings);
  const slots = cursorSlotFacts(input?.slots);
  const snapshot = () => ({ bindings: new Map(facts), slots: slots.snapshot() });

  function forget(written) {
    if (!written) return;
    for (const [binding, { name }] of facts) {
      if (written.has(name)) facts.delete(binding);
    }
    slots.forgetBindings(written);
  }

  return {
    read(node, binding) {
      node.cursorShapes = facts.get(binding)?.shapes;
    },
    readMember: slots.read,
    write(target, value) {
      if (target.kind === "member") return slots.write(target, value);
      const { name, binding } = target;
      const owner = binding.owner?.cursorFrame ?? rootFrame;
      if (binding.staticName || owner !== frame || binding.mutable && frame.writers?.has(name)) return;
      slots.bind(target, value);
      if (!binding.mutable) return;
      if (!hasCursor(value.type)) facts.delete(binding);
      else facts.set(binding, { name, shapes: cursorCompletionShapes(value) });
    },
    enter(statement, writes, effects) {
      if (statement.kind === "block") return;
      const tested = statement.kind === "if" ? statement.condition : statement;
      const compound = unknownWrites.has(statement.kind);
      if (compound || effects.eagerCalls.has(tested)) slots.clear();
      if (compound) forget(writes.byNode.get(statement));
    },
    forget,
    clearSlots: slots.clear,
    snapshot,
    merge([first, ...others]) {
      facts = new Map();
      slots.merge(first ? [first.slots, ...others.map((path) => path.slots)] : []);
      for (const [binding, { name, shapes }] of first?.bindings ?? []) {
        const alternatives = others.map((path) => path.bindings.get(binding)?.shapes);
        if (!alternatives.includes(undefined)) {
          facts.set(binding, { name, shapes: distinctCompletionShapes([shapes, ...alternatives].flat()) });
        }
      }
    },
    checkStages(writes, analyze, completed, finish) {
      const incoming = cursorBindingFacts(rootFrame, frame, snapshot());
      return {
        check(stage) {
          const exits = [];
          const observe = (value, facts) => {
            // A staged delegate can continue writing after its factory returns.
            exits.push(stage.delegate && !stage.forwardsInput ? completed(value) : facts);
          };
          const type = analyze(stage, incoming.snapshot(), observe);
          if (exits.length && exits.every(Boolean)) incoming.merge(exits);
          else incoming.forget(writes.byNode.get(stage));
          incoming.clearSlots();
          return type;
        },
        finish: () => finish(incoming.snapshot()),
      };
    },
  };
}
