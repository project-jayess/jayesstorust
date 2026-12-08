export function symbolMembers(symbol) {
  return symbol?.classMembers ?? symbol?.namespace;
}

export function callSymbol(symbols, callee) {
  const symbol = symbols.get(callee.name);
  return callee.member ? symbolMembers(symbol)?.get(callee.member.name) : symbol;
}

export function inferNamespaceMember({ object, member }, { symbols, shadows }) {
  if (shadows(object.name)) return undefined;
  const binding = symbolMembers(symbols?.get(object.name))?.get(member.name);
  return binding?.staticName ? binding.type : undefined;
}
