export function namespaceExports(symbols, name, shadowed) {
  return shadowed ? undefined : symbols?.get(name)?.namespace;
}

export function inferNamespaceMember({ object, member }, { symbols, shadows }) {
  const namespace = namespaceExports(symbols, object.name, shadows(object.name));
  const binding = namespace?.get(member.name);
  return binding?.staticName ? binding.type : undefined;
}
