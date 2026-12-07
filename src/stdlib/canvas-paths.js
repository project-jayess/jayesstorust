const points = { projectedItems: {
  projectedFields: ["x", "y"].map((name) => ({ name, type: "number" })),
} };

export function pathBuiltins({ surface, color, strokeOptions, dependency }) {
  const base = [surface, points, color];
  const operation = (symbol, parameterTypes = base) => ({
    rustPath: `crate::jayess_canvas_paths::${symbol}`, dependency, parameterTypes, returnType: surface,
  });
  return [
    ["fillPolygon", operation("fill_polygon")],
    ["fillTriangle", operation("fill_triangle")],
    ...[["drawPolyline", "draw_polyline"], ["drawPolygon", "draw_polygon"], ["drawTriangle", "draw_triangle"]]
      .map(([name, symbol]) => [name, {
        ...operation(symbol),
        overloads: new Map([[4, operation(`${symbol}_with_options`, [...base, strokeOptions])]]),
      }]),
  ];
}
