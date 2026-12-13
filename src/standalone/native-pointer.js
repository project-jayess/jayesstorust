export function nativePointer(form) {
  if (form === "box") { return "std::boxed::Box"; }
  if (form === "rc") { return "std::rc::Rc"; }
  if (form === "arc") { return "std::sync::Arc"; }
  return "";
}
