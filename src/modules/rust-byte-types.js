export function isMutableRustBytes(type) {
  return type === "&mut [u8]" || type === "&mut Vec<u8>";
}

export function rustByteArrayLength(type) {
  return /^(?:&(?:'static |mut )?)?\[u8\s*;\s*(0|[1-9][0-9]*)\]$/u.exec(type)?.[1];
}
