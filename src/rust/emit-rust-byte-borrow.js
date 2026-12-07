import { emitThrow } from "./emit-exceptions.js";

export function borrowRustBytes(value, mutable = false) {
  return `${value}.try_borrow${mutable ? "_mut" : ""}().unwrap_or_else(|_| {
    ${emitThrow('"Conflicting Rust byte buffer borrows"')}
  })`;
}

export function prepareRustByteBorrow(type, value, setup, lifted, fromSlice = (slice) => slice) {
  const mutable = type.startsWith("&mut");
  const guard = `${value}_borrowed`;
  const borrow = (bytes) => borrowRustBytes(bytes, mutable);
  const convert = (bytes) => type === "&mut Vec<u8>" ? `&mut **${bytes}`
    : fromSlice(`${bytes}.${mutable ? "as_mut_slice" : "as_slice"}()`);
  const input = lifted ? `${value}.as_ref().map(|bytes| ${borrow("bytes")})` : borrow(value);
  setup.push(`let ${mutable ? "mut " : ""}${guard} = ${input};`);
  const direct = type === "&mut Vec<u8>" ? `&mut *${guard}` : convert(guard);
  return lifted ? `${guard}.${mutable ? "as_mut" : "as_ref"}().map(|bytes| ${convert("bytes")})` : direct;
}
