import { Button, TextInput } from "@jayess/gui";
import { WebView } from "@jayess/gui/webview";
import { Hint, Panel } from "./layout.js";

function BrowserActions({ state, theme }) {
  return <group>
    <TextInput id="browser-url" x={14} y={44} w={324} h={36} theme={theme} value={state.url}
      type="text" placeholder="HTTP or HTTPS URL" onChange={(value = "") => { state.url = value; }}
      onSubmit={(value = "") => { state.url = value; state.webCommand = "url"; }}/>
    <Button id="open-url" x={347} y={44} w={62} theme={theme} label="Go"
      onClick={() => { state.webCommand = "url"; }}/>
    <Button id="inline-page" x={421} y={44} w={117} theme={theme} label="Inline HTML"
      onClick={() => { state.webCommand = "inline"; }}/>
    <Button id="packaged-page" x={548} y={44} w={155} theme={theme} label="Packaged form"
      onClick={() => { state.webCommand = "packaged"; }}/>
    <Button id="focus-browser" x={713} y={44} w={126} theme={theme} label="Focus web"
      onClick={() => { state.webCommand = "focus"; }}/>
    <Button id="toggle-browser" x={849} y={44} w={129} theme={theme} label="Show / hide"
      onClick={() => { state.webCommand = "visibility"; }}/>
  </group>;
}

export function BrowserPage({ state, theme, web }) {
  return <Panel x={16} w={992} h={538} title="Embedded WebView2">
    <BrowserActions state={state} theme={theme}/>
    <Hint x={14} y={89} w={964} h={18}>
      Resize the window and try the form, CSS, scripts, and links.
    </Hint>
    <rectangle x="14" y="110" w="964" h="414" fill="#eaf3f6" outline="#9db2bf"
      text="Browser hidden" font-family="qa-ui" font-color="#42596e"/>
    <WebView view={web} x={15} y={111} w={962} h={412} visible={state.webVisible}/>
  </Panel>;
}
