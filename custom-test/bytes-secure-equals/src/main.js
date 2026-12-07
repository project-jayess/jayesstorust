import { fromUtf8, secureEquals } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const value = fromUtf8("jayess");
  if (!secureEquals(value, fromUtf8("jayess")) || !secureEquals(value, value)) { return 1; }
  if (secureEquals(value, fromUtf8("jayesS")) || secureEquals(value, fromUtf8("jay"))) { return 2; }
  if (!secureEquals(fromUtf8(""), fromUtf8(""))) { return 3; }
  print(42);
  return 42;
}
