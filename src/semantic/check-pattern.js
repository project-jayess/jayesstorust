import { checkExpression } from "./check-expression.js";
import { projectPatternEntry } from "./pattern-projection.js";
import { isRecordType } from "./value-types.js";

const readProjection = (read) => read();

export function checkPattern(pattern, type, context, bind) {
  projectPattern(pattern, type, (node) => checkExpression(node, context), context.fail, bind, { annotate: true });
}

export function projectPattern(pattern, type, check, fail, bind, options = {}) {
  const { annotate, deferType, readEntry = readProjection } = options;
  if (deferType?.(type)) return;
  if (pattern.kind === "identifier" || pattern.kind === "member") {
    bind(pattern, type);
    return;
  }
  if (pattern.kind === "arrayPattern" && type?.kind !== "array" && type?.restMinimum === undefined) {
    fail(pattern, "An array pattern requires an array value");
  }
  if (pattern.kind === "objectPattern" && !isRecordType(type)) fail(pattern, "An object pattern requires an object value");
  const layout = { type, array: pattern.kind === "arrayPattern", excluded: new Set(), computedObjectKey: false };
  for (const projection of pattern.entries) {
    const { target, fallback } = projection;
    const member = annotate ? projection.member : { ...projection.member };
    const result = readEntry(() => projectPatternEntry(member, fallback, layout, check, fail));
    // Rest is sparse after a computed key even when its projection is deferred.
    if (!layout.array) {
      if (!member.subscript) layout.excluded.add(member.name);
      else if (member.subscript.kind === "string") layout.excluded.add(member.subscript.value);
      else layout.computedObjectKey = true;
    }
    if (!result) continue;
    if (annotate) Object.assign(projection, result);
    projectPattern(target, result.resultType, check, fail, bind, options);
  }
}
