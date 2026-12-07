import { patternKeyChoices } from "../ast/pattern-key-choices.js";

export function saveComputedKey(key, save) {
  const choices = patternKeyChoices(key);
  return { ...key, choices, subscript: save(key.subscript) };
}

export function saveLiteralEntries(entries, record, save) {
  for (let index = entries.length - 1; index >= 0; index--) {
    const entry = entries[index];
    if (entry.spread) {
      // A spread reads the slots now. Retaining just its source would read them again on resume.
      const copy = {
        kind: record ? "recordConstruction" : "spreadArray", offset: entry.value.offset, entries: [{ ...entry }],
      };
      entry.value = save(copy);
    } else {
      entry.value = save(entry.value);
      if (entry.key?.subscript) entry.key = saveComputedKey(entry.key, save);
    }
  }
}
