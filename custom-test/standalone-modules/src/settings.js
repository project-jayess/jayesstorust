export var total = 7;
export const bonus = 100;

function bump(amount = 1) {
  total = total + amount;
  return total;
}

export { bump as increase };
