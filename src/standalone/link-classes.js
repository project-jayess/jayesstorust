import { join } from "jayess:array";
import { edgeError } from "./module-graph.js";
import { addMember, callTypes, findMember, moduleMember } from "./module-members.js";
import { parameterArity, parameterKinds } from "./parameter-list.js";

export function rustClass(moduleId, index) {
  return join(["jayess_class_", moduleId, "_", index], "");
}

export function classBase(module, members, declaration) {
  if (declaration.base === "") { return moduleMember("", "", "", 0, 0); }
  const base = findMember(members, declaration.base);
  if (base.kind !== "class") { edgeError(module, declaration.baseOffset, "A base class must name an earlier or imported Jayess class"); }
  return base;
}

export function declareClasses(module, id, members) {
  var index = 0;
  for (const declaration of module.classes) {
    const base = classBase(module, members, declaration);
    var arity = { minimum: base.minimum, maximum: base.maximum };
    var types = base.types;
    var hasConstructor = false;
    for (const item of declaration.items) {
      if (item.kind === "constructor") {
        if (hasConstructor) { edgeError(module, item.offset, "Duplicate class member 'constructor'"); }
        hasConstructor = true;
        arity = parameterArity(item.args);
        types = callTypes(parameterKinds(item.args), "record");
      }
    }
    addMember(members, moduleMember(declaration.identifier, "class", rustClass(id, index),
      arity.minimum, arity.maximum, false, types), module, declaration.offset, "module binding");
    index = index + 1;
  }
}
