export function markModuleAwaits(initializers) {
  let awaits = false;

  function visit(node) {
    if (!node || typeof node !== "object") return;
    if (node.kind === "closure") return;
    if (node.kind === "classInitialization") {
      for (const { expression } of node.declaration.memberKeys) visit(expression);
      return;
    }
    if (node.kind === "await" || (node.kind === "forEach" && node.mode === "awaitOf")) {
      node.moduleAwait = true;
      awaits = true;
    }
    for (const child of Object.values(node)) visit(child);
  }

  visit(initializers);
  return awaits;
}
