export function ScrollArea({ id, w, h, children, x = 0, y = 0, overflow = "auto",
  overflowX = null, overflowY = null }) {
  return (<group id={id} w={w} h={h} x={x} y={y}
    overflow-x={overflowX ?? overflow} overflow-y={overflowY ?? overflow}>{children}</group>);
}
