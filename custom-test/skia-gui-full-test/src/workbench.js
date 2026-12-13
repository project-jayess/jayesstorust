import { map } from "jayess:array";
import { Button } from "@jayess/gui";
import { controlTheme } from "./layout.js";
import { ControlsPage } from "./controls.js";
import { DatesPage } from "./dates.js";
import { ColorTimePage } from "./color-time.js";
import { CanvasPage } from "./canvas-page.js";
import { ImagesPage } from "./images-page.js";
import { BrowserPage } from "./browser-page.js";
import { MediaPage } from "./media-page.js";

function Tabs({ state, theme }) {
  const tabs = [{ key: "controls", label: "Controls" }, { key: "dates", label: "Dates" },
    { key: "color", label: "Color & clocks" }, { key: "canvas", label: "Canvas" },
    { key: "images", label: "Images" }, { key: "web", label: "WebView" }, { key: "media", label: "Media" }];
  const items = map(tabs, (tab, index) => {
    const page = tab.key;
    const selected = page === state.page;
    return <Button id={`tab-${page}`} x={16 + index * 143} y={62} w={132} h={36} label={tab.label} theme={theme}
      style={{ fill: selected ? "#17807d" : "#29445b", outline: selected ? "#7bd0c3" : "#597284",
        hoverFill: "#32647a", pressedFill: "#15414c", textColor: "#fff" }}
      onClick={() => { state.page = page; }}/>;
  });
  return <group>{items}</group>;
}

function Content({ state, theme, web, backend, players }) {
  if (state.page === "controls") { return <ControlsPage state={state} theme={theme}/>; }
  if (state.page === "dates") { return <DatesPage state={state} theme={theme}/>; }
  if (state.page === "color") { return <ColorTimePage state={state} theme={theme}/>; }
  if (state.page === "canvas") { return <CanvasPage state={state} theme={theme} backend={backend}/>; }
  if (state.page === "images") { return <ImagesPage state={state} theme={theme}/>; }
  if (state.page === "media") { return <MediaPage players={players} theme={theme}/>; }
  return <BrowserPage state={state} theme={theme} web={web}/>;
}

export function workbench({ state, web, backend, players }) {
  const theme = controlTheme();
  return <scene w="1024" h="720" background="#e9f1f5">
    <rectangle w="1024" h="111" fill="#142b40" pointer-events="none"/>
    <text x="16" y="11" w="990" h="37" font-family="qa-ui" font-size="29" font-color="#ffffff"
      pointer-events="none">Skia GUI full test</text>
    <Tabs state={state} theme={theme}/>
    <group y="122" w="1024" h="538"><Content state={state} theme={theme} web={web} backend={backend} players={players}/></group>
    <rectangle y="674" w="1024" h="46" fill="#17364b" pointer-events="none"/>
    <text id="activity" x="18" y="683" w="986" h="28" font-family="qa-ui" font-size="15"
      font-color="#edf7fb" text-align-y="middle" pointer-events="none">{state.note}</text>
  </scene>;
}
