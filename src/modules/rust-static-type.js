export function isRustStaticType(type) {
  return !/&(?!'static )|'(?!static\b)[A-Za-z_]\w*/u.test(type);
}
