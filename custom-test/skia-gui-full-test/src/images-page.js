import { Button } from "@jayess/gui";
import { Hint, Label, Panel } from "./layout.js";

function RasterTile({ id = "", source, label, x, y, w = 126 }) {
  return <group x={x} y={y} w={w} h="95">
    <rectangle w={w} h="67" fill="#edf3f7" corners="4" pointer-events="none"/>
    <image id={id === "" ? source : id} src={source} w={w} h="67"/>
    <Label y={70} w={w}>{label}</Label>
  </group>;
}

export function ImagesPage({ state, theme }) {
  return <group>
    <Panel x={16} w={992} h={249} title="Raster codecs, transforms, and alpha">
      <RasterTile id="swap-image" x={14} y={43} source={state.swapImage ? "jpg" : "chart"} label="PNG / JPEG"/>
      <RasterTile x={153} y={43} source="bmp" label="BMP"/>
      <RasterTile x={292} y={43} source="tga" label="TGA"/>
      <RasterTile x={431} y={43} source="webpStill" label="WebP"/>
      <RasterTile x={570} y={43} source="gifStill" label="GIF first frame"/>
      <RasterTile x={709} y={43} source="netpbm" label="PPM"/>
      <RasterTile x={848} y={43} source="gray" label="PGM"/>
      <RasterTile x={14} y={149} source="mirror" label="Horizontal flip"/>
      <RasterTile x={153} y={149} source="rotated" label="Crop, flip, rotate"/>
      <RasterTile x={292} y={149} source="combined" label="Blit and alpha"/>
      <Button id="switch-image" x={431} y={152} w={167} theme={theme} label="Switch PNG / JPEG"
        onClick={() => { state.swapImage = !state.swapImage; state.updateImage = true; }}/>
      <Hint x={431} y={199} w={541}>The white corner marker reveals flips and crop placement. The lower tiles use the pixels from the same source.</Hint>
    </Panel>
    <Panel x={16} y={261} w={992} h={277} title="Native animated images">
      <image id="webp-anim" x="14" y="43" w="222" h="124" src="webp" autoplay={true}/>
      <image id="gif-anim" x="261" y="43" w="222" h="124" src="gif" autoplay={true}/>
      <image id="webp-poster" x="508" y="43" w="222" h="124" src="webp" startframe="4"/>
      <image id="webp-range" x="755" y="43" w="222" h="124" src="webp" autoplay={true}
        loopcount="1" startframe="5" endframe="2" duration="1400"/>
      <Label x={14} y={174} w={225}>WebP loop</Label><Label x={261} y={174} w={225}>GIF loop</Label>
      <Label x={508} y={174} w={225}>Shared handle · still frame</Label>
      <Label x={755} y={174} w={225}>Wrapped range · one loop</Label>
      <Button id="pause-animation" x={14} y={217} w={145} theme={theme} label="Pause / resume"
        onClick={() => { state.playing = !state.playing; state.note = state.playing ? "Animation clock running" : "Animation clock paused"; }}/>
      <Button id="reset-animation" x={171} y={217} w={145} theme={theme} label="Restart frames"
        onClick={() => { state.restart = true; state.playing = true; state.note = "Image playback restarted"; }}/>
      <Hint x={334} y={218} w={640}>The range tile finishes on its last frame. The two loop tiles keep moving.</Hint>
    </Panel>
  </group>;
}
