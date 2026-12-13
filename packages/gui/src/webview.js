import { id } from "jayess:webview";

export function WebView({ view, x = 0, y = 0, w = 360, h = 240, visible = true }) {
  return <group id={id(view)} x={x} y={y} w={w} h={h} visible={visible}/>;
}
