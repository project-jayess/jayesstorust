export function isMutableRustBytes(type) {
  return type === "&mut [u8]" || type === "&mut Vec<u8>";
}
