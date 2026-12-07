export function rustAliasExpansion() {
  const argumentsByText = new Map();
  const argumentTexts = [];
  const scopes = new WeakMap();
  return {
    cache(definitions) {
      if (!scopes.has(definitions)) scopes.set(definitions, { resolved: new Map(), active: new Set() });
      return scopes.get(definitions);
    },
    protect(argument) {
      // Keep a resolved argument opaque when expanding the alias in its declaring module.
      if (!argumentsByText.has(argument)) {
        argumentsByText.set(argument, `\u0001${argumentTexts.length}\u0002`);
        argumentTexts.push(argument);
      }
      return argumentsByText.get(argument);
    },
    restore(type, limit) {
      if (type === undefined) return undefined;
      let size = type.length;
      const expand = (text, before) => text.replace(/\u0001(\d+)\u0002/gu, (placeholder, index) => {
        const argumentIndex = Number(index);
        if (size > limit || argumentIndex >= before) return placeholder;
        const value = argumentTexts[argumentIndex];
        size += value.length - placeholder.length;
        return size > limit ? placeholder : expand(value, argumentIndex);
      });
      const result = expand(type, argumentTexts.length);
      return size > limit ? undefined : result;
    },
  };
}
