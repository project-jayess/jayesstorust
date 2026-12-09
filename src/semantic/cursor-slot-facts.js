import { cursorCompletionShapes, distinctCompletionShapes, hasCursor } from "./generator-completion-analysis.js";

function literalSlots(value) {
  if (value.kind === "array") return value.elements;
  if (value.kind === "record") return value.fields.map((field) => field.value);
}

function initializedSlots(values) {
  const slots = new Map();
  for (const [index, value] of values.entries()) {
    if (hasCursor(value.type)) slots.set(index, cursorCompletionShapes(value));
  }
  return slots;
}

export function cursorSlotFacts(input) {
  let aliases = new Map(input?.aliases);
  let slots = new Map(input?.slots);

  function memberIndex(node) {
    if (!node.memberAlternatives && node.member.index >= 0) return node.member.index;
  }

  return {
    read(node) {
      const index = memberIndex(node);
      if (index === undefined) return undefined;
      const value = literalSlots(node.object)?.[index];
      if (value && hasCursor(value.type)) return cursorCompletionShapes(value);
      const alias = aliases.get(node.object.binding);
      return slots.get(alias?.origin)?.get(index);
    },
    bind({ name, binding }, value) {
      const values = literalSlots(value);
      const initialized = values && initializedSlots(values);
      const origin = initialized?.size ? value : aliases.get(value.binding)?.origin;
      if (!origin) {
        aliases.delete(binding);
        return;
      }
      aliases.set(binding, { name, origin });
      if (initialized) slots.set(origin, initialized);
    },
    write(node, value) {
      const index = memberIndex(node);
      const alias = aliases.get(node.object.binding);
      if (!alias || index === undefined) {
        slots.clear();
        return;
      }
      const values = new Map(slots.get(alias.origin));
      if (hasCursor(value.type)) values.set(index, cursorCompletionShapes(value));
      else values.delete(index);
      slots.set(alias.origin, values);
    },
    forgetBindings(written) {
      for (const [binding, { name }] of aliases) {
        if (written?.has(name)) aliases.delete(binding);
      }
    },
    clear: () => slots.clear(),
    snapshot: () => ({ aliases: new Map(aliases), slots: new Map(slots) }),
    merge([first, ...others]) {
      aliases = new Map();
      slots = new Map();
      for (const [binding, alias] of first?.aliases ?? []) {
        if (others.every((path) => path.aliases.get(binding)?.origin === alias.origin)) aliases.set(binding, alias);
      }
      const origins = new Set([...aliases.values()].map(({ origin }) => origin));
      for (const origin of origins) {
        const values = new Map();
        for (const [index, shapes] of first.slots.get(origin) ?? []) {
          const alternatives = others.map((path) => path.slots.get(origin)?.get(index));
          if (!alternatives.includes(undefined)) {
            values.set(index, distinctCompletionShapes([shapes, ...alternatives].flat()));
          }
        }
        if (values.size) slots.set(origin, values);
      }
    },
  };
}
