import { readField } from "./emit-object.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { quotedString, rustType } from "./value-types.js";
import { emitClassFieldKeys } from "./emit-class-field-keys.js";

export function emitValueIterator(source, iteration, element, forwardsInput = false) {
  switch (iteration.kind) {
    case "classKeys":
      return emitClassFieldKeys(source, iteration.fields);
    case "keys": {
      const keys = iteration.keys.map(quotedString);
      if (!keys.length) return "std::iter::empty::<std::rc::Rc<str>>()";
      if (!iteration.sparse) return `[${keys.join(", ")}].into_iter().map(std::rc::Rc::<str>::from)`;
      const present = keys.map((key, index) => `slots.${index}.is_some().then_some(${key})`);
      return `{ let slots = ${source}.borrow(); [${present.join(", ")}] }
        .into_iter().flatten().map(std::rc::Rc::<str>::from)`;
    }
    case "dictionaryKeys":
      return `{ let keys: Vec<_> = ${source}.borrow().keys().cloned().collect(); keys.into_iter() }`;
    case "vectorKeys":
      return `{ let length = ${source}.borrow().len(); (0..length).map(|index| std::rc::Rc::<str>::from(index.to_string())) }`;
    case "mixed": {
      const boxed = `Box<dyn Iterator<Item = ${rustType(element)}>>`;
      return matchUnion(source, iteration.type, "source", (value, type) => {
        const plan = iteration.alternatives[iteration.type.members.indexOf(type)];
        const items = emitValueIterator(value, plan.iteration, plan.element, forwardsInput);
        const converted = convertValue("item", plan.element, element);
        return `{ let items: ${boxed} = Box::new((${items}).map(|item| ${converted})); items }`;
      });
    }
    case "elements": {
      if (!iteration.types.length) return "std::iter::empty::<()>()";
      const arms = iteration.types.map((type, index) => {
        const field = readField(source, { type, index });
        return `${index} => ${convertValue(field, type, element)},`;
      });
      return `(0..${iteration.types.length}_usize).map(move |index| {
        match index { ${arms.join(" ")} _ => unreachable!() }
      })`;
    }
    case "sequence":
      return `(0..${source}.len()).map(move |index| ${source}[index].clone())`;
    case "iterator":
      return forwardsInput ? `crate::jayess_delegate_iterator(${source})`
        : `std::iter::from_fn(move || ${source}.borrow_mut().next())`;
    case "vector":
      return `{ let snapshot = ${source}.borrow().clone(); snapshot.into_iter() }`;
    case "characters":
      return `{
        let mut offset = 0;
        std::iter::from_fn(move || {
          let ch = ${source}[offset..].chars().next()?;
          let start = offset;
          offset += ch.len_utf8();
          Some(std::rc::Rc::<str>::from(&${source}[start..offset]))
        })
      }`;
    default:
      throw new TypeError(`Unsupported value iterator: ${iteration.kind}`);
  }
}
