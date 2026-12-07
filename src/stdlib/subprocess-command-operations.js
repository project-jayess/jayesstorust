const projections = [["Text", "string"], ["Bytes", "bytes"], ["Json", "jsonValue"]];

export const subprocessCommandOperations = new Map([
  ["subprocess.runSync", { mode: "sync" }],
  ["subprocess.run", { mode: "task" }],
  ["subprocess.spawn", { mode: "handle" }],
  ...projections.flatMap(([suffix, projection]) => [
    [`subprocess.run${suffix}Sync`, { mode: "sync", projection }],
    [`subprocess.run${suffix}`, { mode: "task", projection }],
  ]),
]);
