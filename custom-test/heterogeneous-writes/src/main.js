import { print } from "jayess:console";

function main() {
  const values = [0, "before"];
  const record = { amount: 0, status: "waiting" };
  const numberIndex = 0;
  const textIndex = 1;
  const amount = "amount";
  const status = "status";
  values[numberIndex] = numberIndex === 0 ? 20 : "wrong";
  values[textIndex] = "after";
  ({ amount: record[amount], status: record[status] } = { amount: 22, status: "ready" });
  if (values[textIndex] === "after" && record[status] === "ready") {
    const result = values[0] + record.amount;
    print(result);
    return result;
  }
  return 0;
}
