const shapesByResumeType = new WeakMap();

export function rememberResumeShapes(type, shapes) {
  shapesByResumeType.set(type, shapes);
  return type;
}

export const generatorResumeShapes = (type) => shapesByResumeType.get(type);
