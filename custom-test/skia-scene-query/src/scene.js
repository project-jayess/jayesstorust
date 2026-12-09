export function markup() {
  return `<scene w="96" h="52">
    <group id="stack" x="4" y="3">
      <rectangle id="base" w="28" h="22" fill="#246"/>
      <ellipse id="front" w="28" h="22" fill="#d75"/>
    </group>
    <rectangle x="18" y="14" w="1" h="1" fill="#fff"/>
    <group visible="false">
      <rectangle id="hidden" x="4" y="3" w="28" h="22" fill="#000"/>
    </group>
    <rectangle id="transparent" x="4" y="3" w="28" h="22" fill="#000" opacity="0"/>
    <group x="38" y="5" w="40" h="14" layout="row" gap="2">
      <rectangle id="first" w="8" h="8" fill="#49a"/>
      <rectangle id="dots" w="8" h="8" points="(0,0), (4,0)" corners="3" fill="#9a4"/>
    </group>
    <line id="stroke" points="(40,28), (60,28)" outline="#ffd" outline-thickness="4"/>
    <polygon id="triangle" points="(69,20), (88,20), (69,44)" fill="#ad6"/>
    <ellipse id="ring" x="10" y="30" w="16" h="14" outline="#c4a" outline-thickness="4"/>
    <rectangle id="border" x="93" y="40" w="10" h="5" fill="#aad"/>
  </scene>`;
}
