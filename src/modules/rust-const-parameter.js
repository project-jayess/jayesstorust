// Keep function const parameters distinct from constants in each alias's scope.
export function rustConstParameter(index) {
  return `\u0003${index}\u0004`;
}

export function rustConstParameterIndex(text) {
  const value = text.trim().replace(/^\{\s*([^{}]+?)\s*\}$/u, "$1");
  const index = /^\u0003(\d+)\u0004$/u.exec(value)?.[1];
  return index === undefined ? undefined : Number(index);
}

export function substituteRustConstParameters(type, values) {
  return type.replace(/\u0003(\d+)\u0004/gu, (_, index) => String(values[Number(index)]));
}
