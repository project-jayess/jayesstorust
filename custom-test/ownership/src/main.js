import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  const returned = message();
  if (returned === "Jayess \ud83d\ude80\n") {
    return 42;
  }
  return 0;
}

function message() {
  const original = 'Jayess 🚀\n';
  const alias = original;
  if (original) {
    return alias;
  }
  return "";
}
