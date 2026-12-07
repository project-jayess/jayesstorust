const digits = /^(?:[0-9][0-9_]*|0x[0-9a-fA-F_]+|0o[0-7_]+|0b[01_]+)(?:usize)?$/u;

export function rustConstLength(text) {
  const literal = text.trim();
  if (!digits.test(literal)) return undefined;
  const normalized = literal.replace(/usize$/u, "").replace(/_/gu, "");
  if (!/^(?:[0-9]+|0x[0-9a-fA-F]+|0o[0-7]+|0b[01]+)$/u.test(normalized)) return undefined;
  return BigInt(normalized).toString();
}

