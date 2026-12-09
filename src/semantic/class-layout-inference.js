const activeLayouts = new WeakMap();
const initializerChecks = new WeakSet();

export const checkingClassInitializer = (inference) => initializerChecks.has(inference);

export function inferInitializerFields(inference, check) {
  if (initializerChecks.has(inference)) return check();
  initializerChecks.add(inference);
  try {
    return check();
  } finally {
    initializerChecks.delete(inference);
  }
}

export function inferClassLayout(inference, classId, check, recursive) {
  let active = activeLayouts.get(inference);
  if (!active) {
    active = new Set();
    activeLayouts.set(inference, active);
  }
  if (active.has(classId)) return recursive();
  active.add(classId);
  try {
    return check();
  } finally {
    active.delete(classId);
  }
}
