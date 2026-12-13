import { Option, ScrollArea, Select } from "@jayess/gui";

export function selectScene(state) {
  return <scene w="248" h="170" background="#fff">
    <ScrollArea id="pane" w={146} h={80} overflowX="hidden">
      <Select id="level" x={8} y={114} w={124} h={24} value="a" rowHeight={22} maxRows={3}
        onChange={(value = "") => { state.value = value; state.count = state.count + 1; }}>
        <Option value="a">{"First & foremost"}</Option>
        <Option value="b" disabled={true}>Unavailable</Option>
        <Option value="c">Third</Option>
        <Option value="d">Fourth</Option>
        <Option value="e">Fifth</Option>
        <Option value="f">Final</Option>
      </Select>
      <rectangle y="190" w="20" h="20" fill="#ddd"/>
    </ScrollArea>
    <rectangle id="behind" y="81" w="146" h="70" fill="#eee"/>
    <Select id="disabled" x={154} y={4} w={92} h={30} disabled={true}>
      <Option value="a">Disabled</Option>
    </Select>
  </scene>;
}
