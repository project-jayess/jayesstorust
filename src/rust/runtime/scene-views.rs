use crate::jayess_scene_anchor::Anchor;
use crate::jayess_scene_scroll_state::{PaneKey, ScrollState};
use crate::jayess_scene_shape::Shape;
use crate::jayess_scene_viewport::{Offset, Overflow, Viewport};
use skia_safe::{Point, Rect};
use std::rc::Rc;

pub(crate) struct GroupBox {
    pub(crate) id: Option<Rc<str>>,
    pub(crate) bounds: Rect,
    pub(crate) overflow: Overflow,
}

#[derive(PartialEq)]
pub(crate) struct Group {
    pub(crate) id: Option<Rc<str>>,
    pub(crate) viewport: Viewport,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub(crate) enum Layer {
    Contents(usize),
    Bars(usize),
}

#[derive(PartialEq)]
pub(crate) struct SceneViews {
    groups: Vec<Option<Group>>,
    parents: Vec<Option<usize>>,
    layers: Vec<Layer>,
    anchors: Vec<Option<Anchor>>,
}

#[derive(Clone, Copy)]
pub(crate) struct Placement {
    pub(crate) clip: Rect,
    pub(crate) shift: Offset,
}

impl Placement {
    pub(crate) fn local(self, point: Point) -> Point {
        Point::new(point.x - self.shift[0], point.y - self.shift[1])
    }
}

impl SceneViews {
    pub(crate) fn new(
        shapes: &[Vec<Shape>],
        nodes: Vec<Option<GroupBox>>,
        parents: Vec<Option<usize>>,
        tree_parents: Vec<Option<usize>>,
        anchors: Vec<Option<Anchor>>,
    ) -> Self {
        let mut end: Vec<_> = (0..shapes.len()).collect();
        let mut closures = vec![Vec::new(); shapes.len()];
        let mut extents: Vec<_> = shapes
            .iter()
            .map(|shapes| shapes.iter().map(Shape::ink_bounds).reduce(Rect::join2))
            .collect();
        let mut groups: Vec<_> = nodes
            .into_iter()
            .enumerate()
            .rev()
            .map(|(slot, node)| {
                if let Some(parent) = tree_parents[slot] {
                    end[parent] = end[parent].max(end[slot]);
                }
                let group = node.map(|node| {
                    let extent = extents[slot].unwrap_or(node.bounds);
                    let viewport = Viewport::measure(node.bounds, node.overflow, |_| {
                        (
                            (),
                            [
                                (extent.right - node.bounds.left).max(0.0),
                                (extent.bottom - node.bounds.top).max(0.0),
                            ],
                        )
                    })
                    .0;
                    extents[slot] = Some(Rect::join2(node.bounds, viewport.clip(extent)));
                    closures[end[slot]].push(slot);
                    Group {
                        id: node.id,
                        viewport,
                    }
                });
                if let (Some(parent), Some(extent)) = (parents[slot], extents[slot]) {
                    extents[parent] =
                        Some(extents[parent].map_or(extent, |bounds| Rect::join2(bounds, extent)));
                }
                group
            })
            .collect();
        groups.reverse();
        let layers = closures
            .into_iter()
            .enumerate()
            .flat_map(|(slot, groups)| {
                std::iter::once(Layer::Contents(slot)).chain(groups.into_iter().map(Layer::Bars))
            })
            .collect::<Vec<_>>();
        let layers = overlay_order(layers, &tree_parents, &anchors);
        Self {
            groups,
            parents,
            layers,
            anchors,
        }
    }

    pub(crate) fn group(&self, slot: usize) -> Option<&Group> {
        self.groups.get(slot)?.as_ref()
    }

    pub(crate) fn layers(&self) -> impl DoubleEndedIterator<Item = Layer> + '_ {
        self.layers.iter().copied()
    }

    pub(crate) fn ancestors(&self, slot: usize) -> impl Iterator<Item = usize> + '_ {
        std::iter::successors(self.parents[slot], |&parent| self.parents[parent])
    }

    pub(crate) fn has_clips(&self) -> bool {
        self.groups
            .iter()
            .flatten()
            .any(|group| group.viewport.overflow.visible() != [true; 2])
    }

    pub(crate) fn has_anchors(&self) -> bool {
        self.anchors.iter().any(Option::is_some)
    }

    pub(crate) fn positions(&self, clip: Rect, scroll: &ScrollState) -> Vec<Placement> {
        let root = Placement {
            clip,
            shift: [0.0; 2],
        };
        let mut children = Vec::with_capacity(self.parents.len());
        let mut positions = Vec::with_capacity(self.parents.len());
        for (slot, parent) in self.parents.iter().enumerate() {
            let anchor = self.anchors.get(slot).copied().flatten();
            let place = match anchor.zip(self.group(slot)) {
                Some((anchor, group)) => anchor.place(group.viewport.bounds, root, &positions),
                None => parent.map_or(root, |parent| children[parent]),
            };
            positions.push(place);
            let mut child = place;
            if let Some(group) = self.group(slot) {
                let [x, y] = place.shift;
                let mut local = place.clip;
                local.offset((-x, -y));
                child.clip = group.viewport.clip(local);
                child.clip.offset((x, y));
                let [sx, sy] = scroll.get(PaneKey::Group(slot), &group.viewport);
                child.shift = [x - sx, y - sy];
            }
            children.push(child);
        }
        positions
    }
}

fn overlay_order(
    layers: Vec<Layer>,
    parents: &[Option<usize>],
    anchors: &[Option<Anchor>],
) -> Vec<Layer> {
    if !anchors.iter().any(Option::is_some) {
        return layers;
    }
    let mut elevated = Vec::with_capacity(parents.len());
    for (slot, parent) in parents.iter().enumerate() {
        elevated.push(anchors[slot].is_some() || parent.is_some_and(|parent| elevated[parent]));
    }
    let (mut base, overlay): (Vec<_>, Vec<_>) = layers.into_iter().partition(|layer| {
        let (Layer::Contents(slot) | Layer::Bars(slot)) = layer;
        !elevated[*slot]
    });
    base.extend(overlay);
    base
}
