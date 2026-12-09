export function rewriteFieldReferences(node, handlers) {
  if (!node || typeof node !== "object" || node.kind === "closure") return node;
  const rewrite = (value) => rewriteFieldReferences(value, handlers);
  if (Array.isArray(node)) return node.map(rewrite);
  if (node.kind === "call" && node.callee.initializerMember) {
    const call = { ...node, args: node.args.map(rewrite) };
    return handlers.call?.(call, node.callee.initializerMember) ?? call;
  }
  if (node.kind === "identifier" && node.initializerMember) {
    return handlers.read?.(node, node.initializerMember) ?? node;
  }
  return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, rewrite(value)]));
}
