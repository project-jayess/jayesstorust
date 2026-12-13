import { play, pause, seek, setLoop, setMuted, setVolume, status } from "jayess:media";
import { Button } from "./button.js";
import { Slider } from "./slider.js";
import { controlStyle } from "./control-style.js";
import { MediaTimeline } from "./media-timeline.js";
import { playerView, refreshPlayer } from "./media-refresh.js";

function colors({ fontFamily = "", textColor = "#163047", track = "#dbe5ee", accent = "#16847c", focusOutline = "#b25e0b" }) {
  return { fontFamily, textColor, track, accent, focusOutline };
}

export function MediaControls({ id = "", player, y = 0, w = 460, frameSource = "", theme = {}, style = {} }) {
  const visuals = colors(controlStyle({ theme, style }));
  const initial = status(player);
  const view = playerView(initial, w);
  const button = (w - 18) / 4;
  return <group y={y} w={w} h="124">
    <MediaTimeline id={`${id}--seek`} player={player} w={w} value={view.position / w}
      track={visuals.track} accent={visuals.accent} focus={visuals.focusOutline}/>
    <text id={`${id}--time`} x="0" y="26" w={w} h="20" font-family={visuals.fontFamily}
      font-color={visuals.textColor} font-size="13" pointer-events="none"
      onFrame={(event, surface) => { refreshPlayer(surface, id, player, frameSource, w, view); }}>{view.caption}</text>
    <Button id={`${id}--play`} y={52} w={button} h={32} label={view.play} theme={theme}
      onClick={() => { if (status(player).playing) { pause(player); } else { play(player); } }}/>
    <Button id={`${id}--restart`} x={button + 6} y={52} w={button} h={32} label="Restart" theme={theme}
      onClick={() => { seek(player, 0); }}/>
    <Button id={`${id}--mute`} x={2 * (button + 6)} y={52} w={button} h={32} label={view.mute} theme={theme}
      onClick={() => { setMuted(player, !status(player).muted); }}/>
    <Button id={`${id}--loop`} x={3 * (button + 6)} y={52} w={button} h={32} label={view.loop} theme={theme}
      onClick={() => { setLoop(player, !status(player).looping); }}/>
    <text y="98" w="62" h="20" font-family={visuals.fontFamily} font-color={visuals.textColor} font-size="13"
      pointer-events="none">Volume</text>
    <Slider id={`${id}--volume`} x={66} y={96} w={w - 66} max={100} step={1} value={initial.volume * 100}
      style={{ track: visuals.track, thumb: visuals.accent, focusOutline: visuals.focusOutline }}
      onChange={(value = 0) => { setVolume(player, value / 100); }}/>
  </group>;
}
