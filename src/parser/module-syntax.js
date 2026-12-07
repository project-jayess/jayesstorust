function readSource(cursor) {
  if (cursor.current.kind !== "string") cursor.fail("Expected a module specifier string");
  if (cursor.current.text.includes("\\")) cursor.fail("Escape sequences in module specifiers are unsupported");
  const { text, offset } = cursor.advance();
  cursor.expect(";");
  return { specifier: text.slice(1, -1), offset };
}

function externalName(cursor) {
  if (cursor.current.text === "default") {
    const { text: name, offset } = cursor.advance();
    return { name, offset };
  }
  return cursor.identifier();
}

function names(cursor) {
  return cursor.list("}", () => {
    const original = externalName(cursor);
    const alias = cursor.consume("as") ? externalName(cursor) : original;
    return { original, alias };
  });
}

export function parseImport(cursor) {
  const bindings = [];
  let whole = true;
  if (cursor.current.kind !== "string") {
    const defaultImport = cursor.current.kind === "identifier";
    if (defaultImport) {
      bindings.push({ imported: "default", local: cursor.identifier() });
    }
    if (!defaultImport || cursor.consume(",")) {
      if (cursor.consume("*")) {
        cursor.expect("as");
        bindings.push({ imported: "*", local: cursor.identifier() });
      } else {
        cursor.expect("{");
        const named = names(cursor);
        whole = defaultImport || named.length === 0;
        for (const { original, alias } of named) {
          if (alias.name === "default") cursor.fail("An imported binding must have a local identifier");
          bindings.push({ imported: original.name, local: alias });
        }
      }
    }
    cursor.expect("from");
  }
  return { ...readSource(cursor), bindings, whole };
}

export function parseExportList(cursor) {
  if (cursor.consume("*")) {
    cursor.expect("from");
    return { ...readSource(cursor), all: true };
  }
  cursor.expect("{");
  const bindings = names(cursor);
  if (cursor.consume("from")) return { ...readSource(cursor), bindings };
  cursor.expect(";");
  return { bindings };
}
