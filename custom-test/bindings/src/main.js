import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  var value = 10;
  var $total = 0;
  const type = 2;
  {
    const value = 20;
    {
      $total = value * type;
    }
  }
  value = value + $total - 8;
  return value;
}
