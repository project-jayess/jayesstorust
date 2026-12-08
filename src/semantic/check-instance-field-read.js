export function checkInstanceFieldRead(node, binding, closure, fail) {
  const field = node.initializerField;
  if (closure) fail(node, "A field initializer cannot capture 'this' before instance initialization completes");
  if (!binding) fail(node, `Unknown instance field '${field}' in field initializer`);
  if (!binding.type) fail(node, `Cannot use instance field '${field}' before its initializer`);
}
