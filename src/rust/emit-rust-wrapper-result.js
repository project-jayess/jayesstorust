import { emitThrow } from "./emit-exceptions.js";

export function emitRustGuardResult(guard, code, borrowed, convert) {
  const dereferences = 1 + Number(guard.borrowed) + Number(borrowed);
  const contents = `&${"*".repeat(dereferences)}guard`;
  const value = convert(guard.content, contents, !guard.sharedView);
  // A conversion failure must unwind after the guard leaves this scope.
  return `{
    let converted = {
      let guard = ${code};
      std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| ${value}))
    };
    match converted {
      Ok(value) => value,
      Err(payload) => std::panic::resume_unwind(payload),
    }
  }`;
}

export function emitRustWrapperResult(wrapper, code, borrowed, convert) {
  if (wrapper.pinned) {
    const contents = convert(wrapper.output, "pinned.as_ref().get_ref()", wrapper.borrowOutput);
    return `{ let pinned = ${code}; ${contents} }`;
  }
  const shared = borrowed || wrapper.borrowed;
  if (wrapper.copyCell) {
    return convert(wrapper.inner, `(${code}).${shared ? "get" : "into_inner"}()`);
  }
  if (wrapper.once) {
    const accessor = shared ? "get" : "into_inner";
    const fail = emitThrow(JSON.stringify(`Uninitialized returned Rust ${wrapper.name}`));
    const content = `(${code}).${accessor}().unwrap_or_else(|| { ${fail} })`;
    return convert(wrapper.inner, content, shared);
  }
  if (wrapper.reader) {
    const checked = (value, message) =>
      `${value}.unwrap_or_else(|_| { ${emitThrow(JSON.stringify(message))} })`;
    if (!shared) {
      const inner = checked(`(${code}).into_inner()`, `Poisoned returned Rust ${wrapper.name}`);
      return convert(wrapper.inner, inner);
    }
    const read = checked(`lock.${wrapper.reader}()`, `Cannot read returned Rust ${wrapper.name}: locked or poisoned`);
    return `{
      let lock = ${code};
      let contents = ${read};
      ${convert(wrapper.inner, "&*contents", true)}
    }`;
  }
  if (!wrapper.cell) return convert(wrapper.inner, `${shared ? "&" : ""}(${code}).0`, shared);
  if (!shared) return convert(wrapper.inner, `(${code}).into_inner()`);
  return `{
    let cell = ${code};
    let contents = cell.try_borrow().unwrap_or_else(|_| {
      ${emitThrow('"Conflicting borrow of returned Rust RefCell"')}
    });
    ${convert(wrapper.inner, "&*contents", true)}
  }`;
}
