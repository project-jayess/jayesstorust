export const cancellationTokenType = "std::sync::Arc<crate::JayessCancellation>";

export function emitCancellation(operation, [token, reason]) {
  switch (operation) {
    case "cancellation.create":
      return `<${cancellationTokenType}>::default()`;
    case "cancellation.cancel":
      return `{ let token = ${token}; token.set((${reason ?? '"cancelled"'}).to_string()); }`;
    case "cancellation.isCancelled":
      return `(${token}).get().is_some()`;
    case "cancellation.reason":
      return `(${token}).get().map(|reason| std::rc::Rc::<str>::from(reason.as_str()))`;
    default:
      throw new TypeError(`Unsupported cancellation intrinsic: ${operation}`);
  }
}

