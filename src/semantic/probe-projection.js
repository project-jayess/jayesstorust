const unknown = Symbol("unknown projection");

export function probeProjection(project) {
  try {
    return project(() => { throw unknown; });
  } catch (error) {
    if (error !== unknown) throw error;
    return undefined;
  }
}
