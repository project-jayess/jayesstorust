import { emitThrow } from "./exception-payload.js";
import { readStatic } from "./emit-module-state.js";
import { convertValue } from "./emit-union.js";
import { quotedString } from "./value-types.js";

export function emitClassKeyValidation({ groups }) {
  return groups.map(({ fixed, bindings }) => {
    const names = fixed.map(quotedString).join(", ");
    const reads = bindings.map(readStatic).join(", ");
    const duplicate = emitThrow('format!("Duplicate computed class member \'{}\'", key)');
    return `{ let fixed: [&str; ${fixed.length}] = [${names}];
      let mut names: std::collections::BTreeSet<std::rc::Rc<str>> =
        fixed.into_iter().map(std::rc::Rc::<str>::from).collect();
      for key in [${reads}] { if !names.insert(key.clone()) { ${duplicate} } }
    }`;
  }).join(" ");
}

function selectClassKey({ binding, name }, present, absent) {
  return `{ if (${readStatic(binding)}).as_ref() == ${quotedString(name)} { ${present} } else { ${absent} } }`;
}

export function requireClassKey(selection, code) {
  if (!selection) return code;
  return selectClassKey(selection, code, emitMissingClassKey(selection));
}

export function emitMissingClassKey({ name }) {
  return emitThrow(quotedString(`Class member '${name}' is absent`));
}

export function readClassKey(selection, code, actual, type) {
  const present = convertValue(code, actual, type);
  return selection ? selectClassKey(selection, present, convertValue("()", "null", type)) : present;
}
