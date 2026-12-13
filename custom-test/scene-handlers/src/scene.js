function Action({ id, onClick, state }) {
  return (<rectangle onClick={onClick} id={id} w="40" h="18" fill="#234"
    onHover={(event) => { state.hover = event.type; }}>Click</rectangle>);
}

function Panel({ children }) {
  return <group w="56" h="40">{children}</group>;
}

export function scene(state, step) {
  const onClick = () => { state.clicks = state.clicks + step; };
  return (<scene w="60" h="44">
    <Panel>
      <Action id="action" onClick={onClick} state={state}/>
      <text id="editor" y="22" w="54" h="18" text-input={true}
        onChange={(event, surface) => { state.changes = state.changes + 1; }}>Edit</text>
    </Panel>
  </scene>);
}
