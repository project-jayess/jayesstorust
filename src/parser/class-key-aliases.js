import { patternKeyChoices } from "../ast/pattern-key-choices.js";

export function classKeyAliases(initializers) {
  const choices = new Map();
  let next = 0;
  return (name) => {
    for (; next < initializers.length; next++) {
      const statement = initializers[next];
      if (statement.kind !== "declaration" || statement.mutable) continue;
      const keys = patternKeyChoices({ subscript: statement.value }, (binding) => choices.get(binding));
      if (keys) choices.set(statement.target.name, keys);
    }
    return choices.get(name);
  };
}
