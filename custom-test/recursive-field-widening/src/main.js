import { print } from "jayess:console";

function rotate(depth) {
  if (depth === 0) { return null; }
  const previous = rotate(depth - 1);
  return {
    first: previous?.second ?? false,
    second: previous?.third ?? false,
    third: previous?.fourth ?? false,
    fourth: previous?.fifth ?? false,
    fifth: previous?.sixth ?? false,
    sixth: previous?.seventh ?? false,
    seventh: previous?.eighth ?? false,
    eighth: previous?.ninth ?? false,
    ninth: previous?.tenth ?? false,
    tenth: previous?.eleventh ?? false,
    eleventh: previous?.twelfth ?? false,
    twelfth: previous?.first ?? 42,
  };
}

function main() {
  const initial = rotate(1);
  if (initial === null || initial.first !== false || initial.twelfth !== 42) { return 1; }
  const result = rotate(12);
  if (result === null || result.first !== 42 || result.twelfth !== false) { return 2; }
  print(42);
  return 42;
}
