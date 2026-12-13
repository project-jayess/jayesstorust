export const mimeTypes = [
  ["text/html", ["html", "htm"]],
  ["text/css", ["css"]],
  ["text/javascript", ["js", "mjs"]],
  ["application/json", ["json"]],
  ["text/plain", ["txt"]],
  ["text/markdown", ["md"]],
  ["text/csv", ["csv"]],
  ["application/toml", ["toml"]],
  ["text/x-ini", ["ini"]],
  ["image/png", ["png"]],
  ["image/jpeg", ["jpg", "jpeg"]],
  ["image/gif", ["gif"]],
  ["image/svg+xml", ["svg"]],
  ["video/mp4", ["mp4"]],
  ["application/wasm", ["wasm"]],
];

export const mimeBuiltins = new Map([
  ["lookup", "string"], ["extension", "string"], ["isText", "boolean"], ["charset", "string"],
].map(([name, returnType]) => [name, {
  intrinsic: `mime.${name}`, parameterTypes: ["string"], returnType,
}]));
