import { Option, Select, TextInput } from "@jayess/gui";

export function autocompleteScene(state) {
  return <scene w="250" h="218" background="#eef3f8">
    <TextInput id="city" x={8} y={8} w={186} h={30} placeholder="Type a city"
      suggestions={["Stockholm", "Paris", "Stavanger", "Stuttgart", "Bristol"]}
      rowHeight={24} maxRows={2}
      onChange={(value = "") => { state.city = value; state.cityChanges = state.cityChanges + 1; }}
      onSubmit={(value = "") => { state.submitted = value; }}/>
    <Select id="destination" x={8} y={108} w={186} h={30} label="Choose a destination"
      value="alpha" autocomplete={true} rowHeight={24} maxRows={3}
      onChange={(value = "") => { state.destination = value; state.commits = state.commits + 1; }}>
      <Option value="alpha">Alpha</Option>
      <Option value="blocked" disabled={true}>Boulder</Option>
      <Option value="tls">Toulouse</Option>
      <Option value="trs">Tours</Option>
    </Select>
  </scene>;
}
