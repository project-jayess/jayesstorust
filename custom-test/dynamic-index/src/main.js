import { print } from "jayess:console";

function main() {
  const values = [20, 22];
  const index = 1;
  const absent = 10;
  const present = values[index];
  const missing = values[absent];
  const [fallback = 20] = [missing];
  if (missing === null && present !== null && present === 22) {
    const result = fallback + (present ?? 0);
    print(result);
    return result;
  }
  return 0;
}
