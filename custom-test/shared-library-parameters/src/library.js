function score({ base }, [left, right], bonus = base, ...extras) {
  const [first = 0, second = 0] = extras;
  return base + left + right + bonus + first + second;
}

export { score as scoreDefault, score as scoreWithExtras };
