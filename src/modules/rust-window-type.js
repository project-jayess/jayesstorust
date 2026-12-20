export function isRustWindow(type) {
  return type === "Arc<winit::window::Window>" || type === "std::sync::Arc<winit::window::Window>";
}
