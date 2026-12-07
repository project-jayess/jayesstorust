export function rustNestedSharedReference(type) {
  return /^&(?:'static )?(&(?!mut\b).+)$/u.exec(type)?.[1];
}
