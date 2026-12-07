export function curveBuiltins({ surface, color, strokeOptions, dependency }) {
  const operation = (symbol, parameterTypes) => ({
    rustPath: `crate::jayess_canvas_curves::${symbol}`,
    dependency, parameterTypes, returnType: surface,
  });
  const parameters = (coordinates) => [surface, ...Array(coordinates).fill("number"), color];
  const strokes = [
    ["quadraticCurve", "quadratic_curve", 6],
    ["bezierCurve", "bezier_curve", 8],
    ["drawCapsule", "draw_capsule", 4],
  ];
  return [
    ["fillCapsule", operation("fill_capsule", parameters(4))],
    ...strokes.map(([name, symbol, coordinates]) => {
      const args = parameters(coordinates);
      return [name, {
        ...operation(symbol, args),
        overloads: new Map([[args.length + 1, operation(`${symbol}_with_options`, [...args, strokeOptions])]]),
      }];
    }),
  ];
}
