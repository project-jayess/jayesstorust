function choose(enabled, value) {
  var result = null;
  for (var attempt = 0; attempt < 1; attempt = attempt + 1) {
    switch (enabled) {
      case false:
        continue;
      default:
        const next = value;
        result = next;
        break;
    }
  }
  return result;
}

export function label(enabled, text = "ready") {
  const status = "";
  do {
    const status = choose(enabled, text);
    return status;
  } while (false);
}
