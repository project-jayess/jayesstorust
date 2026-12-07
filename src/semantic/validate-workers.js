export function validateWorkers(modules) {
  for (const module of modules) {
    const functions = module.functions.flatMap((fn) => fn.variants);
    if (module.initializer) functions.push(module.initializer);
    for (const fn of functions) {
      for (const call of fn.calls) call.checkWorker?.();
    }
  }
}
