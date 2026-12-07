const label = "é";

function initial() {
  return label;
}

export function choose(text = initial(), fallback = label) {
  return text === fallback;
}
