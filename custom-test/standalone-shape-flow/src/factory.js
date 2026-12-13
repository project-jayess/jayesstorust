function initialPoints() { return 20; }

export class Score {
  points = initialPoints();
}

function makeScore() { return new Score(); }

export function forward(value = makeScore()) { return value; }

export async function load() { return forward(); }
