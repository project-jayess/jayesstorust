import { field, parseUrlEncoded, setField, stringifyUrlEncoded } from "jayess:form";
import { print } from "jayess:console";

function main() {
  const form = parseUrlEncoded("name=initial&name=Jane+Doe&empty=&note=%C3%A9%20%2B");
  if (field(form, "name") !== "Jane Doe" || field(form, "empty") !== "" || field(form, "missing") !== null) { return 1; }
  const alias = setField(form, "name", "A&B");
  if (field(form, "name") !== "A&B" || stringifyUrlEncoded(alias) !== "empty=&name=A%26B&note=%C3%A9+%2B") { return 2; }
  if (stringifyUrlEncoded({ code: "42" }) !== "code=42") { return 3; }
  print(42);
  return 42;
}
