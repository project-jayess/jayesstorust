import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  const store = makeStore(20);
  const alias = store;
  const separate = makeStore(20);
  alias.label = "renamed";
  if (store === alias && store !== separate && store.label === "renamed" && separate.label === "counter") {
    return store.update(1) + alias.update(0);
  }
  return 0;
}

function makeStore(count) {
  return {
    label: "counter",
    update: function(step) {
      count = count + step;
      return count;
    },
  };
}
