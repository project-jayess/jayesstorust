import { join, mutable } from "jayess:array";
import { abiField, bufferLayout, declareLayout } from "./native-abi-layouts.js";
import { abiCollectionLayout, copyAbiItems, releaseAbiItems, stageAbiItems } from "./native-abi-sequence.js";

export function dictionaryShape(layouts, name, rowName, child, source, owned, input) {
  const key = bufferLayout(layouts, input);
  const row = declareLayout(layouts, rowName, mutable([abiField("item_0", key), abiField("item_1", child.rust)]));
  const rust = abiCollectionLayout(layouts, name, row, input);
  const matches = join(["runtime::abi_matches_dictionary(abi_value, |abi_value| ", child.matches, ")"], "");
  if (input) {
    const pair = join(["|abi_row| (String::from_utf8_lossy(unsafe { jayess_read_buffer(&abi_row.item_0) }).into_owned(), ",
      child.conversion, ")"], "");
    const conversion = join(["V::dictionary((", copyAbiItems(source, pair), ").into_iter().collect())"], "");
    return { rust, conversion, release: "", checked: child.checked, borrowed: true, aggregate: true, matches };
  }
  const converted = join(["runtime::abi_dictionary(", source, ", |abi_key, abi_item| ", row,
    " { item_0: jayess_pending.stage(abi_key.as_bytes()), item_1: ", child.conversion, " })"], "");
  const release = releaseAbiItems(owned, join(["jayess_free_buffer(abi_item.item_0); ", child.release], ""));
  return { rust, conversion: stageAbiItems(rust, converted), release, checked: child.checked, borrowed: false, aggregate: true, matches };
}
