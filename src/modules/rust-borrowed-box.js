export function rustBorrowedBox(type) {
  const inner = /^&(?:'static )?(?:(?:std|alloc)::boxed::)?Box<(.+)>$/u.exec(type)?.[1];
  return inner && `Box<${inner}>`;
}
