# Skia XML flow layout

Set `layout="row"` on a scene or group to place children left to right. Use `layout="column"` to stack them top to bottom. `padding` insets the content on all sides and `gap` separates visible flow children. Both are nonnegative pixel values and default to zero.

```xml
<scene w="120" h="60" layout="row" padding="8" gap="4">
  <rectangle id="leading" w="20" h="24" fill="#f98"/>
  <group w="38" h="32" layout="column" gap="3">
    <rectangle w="34" h="12" fill="#6ba"/>
    <rectangle w="25" h="12" fill="#9ad"/>
  </group>
  <pixel position="fixed" xy="(116,56)" fill="#124"/>
</scene>
```

Flow children use their declared width and height, with a one-unit default for pixels. They start at the leading cross-axis edge. Set `position="absolute"` to place a child at its explicit coordinates relative to the parent content box, or `position="fixed"` to use viewport coordinates. Neither consumes flow space. Explicit `position="relative"` ignores coordinates. Scenes and groups without a layout retain explicit-coordinate placement by default.

Hiding a flow child or changing its dimensions relays out siblings during the stable-ID update. Paint order follows XML order.

## Alignment and spacing

On a row or column, `align="start|center|end"` sets each child's cross-axis position. `justify` distributes remaining main-axis space after declared sizes and gaps. It accepts `start`, `center`, `end`, `space-between`, `space-around`, and `space-evenly`. Both default to `start`. Hidden, absolute, and fixed children consume no flow space. When children overflow, the configured gaps remain and no extra space is added.

Run `node custom-test/skia-scene-alignment/run.js` to compare alignment and redistributing space after an update with explicit pixel positions.

Run `node custom-test/skia-scene-layout/run.js` to build the probe and compare layout and reflow against explicitly positioned scenes.

## Responsive dimensions

Box dimensions accept percentages such as `w="50%"`. Width and height resolve independently against the corresponding dimension of the parent's content box after padding. Fixed children resolve against the viewport. The scene root uses numeric pixel dimensions. For a group outside flow, an omitted dimension takes the corresponding dimension of its containing box.

Use `min-width`, `max-width`, `min-height`, and `max-height` to constrain the resolved size. These accept numeric lengths and percentages. The minimum wins if it exceeds the maximum. Flow uses the constrained size, and editing an ancestor's dimensions recalculates descendants and sibling positions during the same stable-ID update.

Run `node custom-test/skia-scene-responsive/run.js` to compare percentage dimensions and their reflow with explicit pixel sizes.

## Flex sizing

Flow boxes can specify `basis` to override their declared main-axis size. It accepts pixels or a percentage of the main-axis content length. `grow` shares surplus space among children with positive weights. `shrink` shares a shortage using each child's weight multiplied by its starting size. Both weights default to zero. When a child reaches a min or max constraint, the allocator redistributes the remaining space among eligible siblings.

`align="stretch"` sizes flow boxes to the cross-axis content size, subject to their min and max constraints. Nested layouts use the allocated box size to resolve their own children. Flow boxes retain declared width and height as their base dimensions. Explicit point coordinates remain in local units.

Run `node custom-test/skia-scene-flex/run.js` to compare flex sizing and nested reflow against explicit layouts.
