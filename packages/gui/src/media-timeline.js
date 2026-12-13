import { elementBounds, setAttribute } from "jayess:canvas";
import { seek, status } from "jayess:media";
import { max, min } from "jayess:math";

export function progress(state) {
  return state.duration > 0 ? min(1, max(0, state.position / state.duration)) : 0;
}

function seekAt(surface, id, player, x) {
  const bounds = elementBounds(surface, id);
  if (bounds !== null && x !== null && bounds.width > 0) {
    const duration = status(player).duration;
    seek(player, (x - bounds.x) / bounds.width * duration);
  }
}

function seekByKey(player, key) {
  const state = status(player);
  if (key === "home") { seek(player, 0); }
  else if (key === "end") { seek(player, state.duration); }
  else if (key === "left" || key === "down") { seek(player, state.position - 5); }
  else if (key === "right" || key === "up") { seek(player, state.position + 5); }
}

export function MediaTimeline({ id = "", player, x = 0, y = 0, w = 460, value = 0,
  track = "#dbe5ee", accent = "#16847c", focus = "#b25e0b" }) {
  return <group x={x} y={y} w={w} h="22">
    <rectangle id={id} w={w} h="22" corners="4" fill={track} outline="rgba(0,0,0,0)"
      pointer-events="bounding-box" focusable={true}
      onPress={(event, surface) => { if (event.button === "left") { seekAt(surface, id, player, event.x); } }}
      onDrag={(event, surface) => { seekAt(surface, id, player, event.x); }}
      onKeyDown={(event, surface) => { seekByKey(player, event.key ?? ""); }}
      onFocus={(event, surface) => { setAttribute(surface, id, "outline", focus); }}
      onBlur={(event, surface) => { setAttribute(surface, id, "outline", "rgba(0,0,0,0)"); }}/>
    <rectangle id={`${id}--progress`} y="8" w={w * value} h="6" corners="3" fill={accent} pointer-events="none"/>
  </group>;
}
