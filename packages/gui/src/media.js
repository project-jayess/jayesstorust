import { MediaControls } from "./media-controls.js";

export function VideoPlayer({ id = "", player, frameSource = "video", x = 0, y = 0, w = 480, h = 270,
  theme = {}, style = {}, background = "#0b1520" }) {
  return <group x={x} y={y} w={w} h={h + 138}>
    <rectangle w={w} h={h} fill={background} pointer-events="none"/>
    <image id={`${id}--frame`} src={frameSource} w={w} h={h} fit="contain"/>
    <MediaControls id={id} y={h + 10} w={w} player={player} frameSource={frameSource} theme={theme} style={style}/>
  </group>;
}

export function AudioPlayer({ id = "", player, x = 0, y = 0, w = 360, theme = {}, style = {} }) {
  return <group x={x} y={y} w={w} h="124">
    <MediaControls id={id} w={w} player={player} theme={theme} style={style}/>
  </group>;
}
