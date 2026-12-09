import { delay, rejected, sleep } from "jayess:async";

export var order = "";
export const base = await delay(19, 2);

try {
  await rejected("use defaults");
} catch (reason) {
  if (reason !== "use defaults") { throw reason; }
  order = "A";
} finally {
  await sleep(0);
  order = `${order}B`;
}

export function record(step) {
  order = `${order}${step}`;
}
