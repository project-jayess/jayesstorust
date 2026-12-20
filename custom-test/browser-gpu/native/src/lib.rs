mod scene;

use scene::Scene;
use std::{cell::RefCell, collections::HashMap, sync::Arc};
use winit::window::{Window, WindowId};

thread_local! {
    static SCENES: RefCell<HashMap<WindowId, Scene>> = RefCell::default();
}

pub fn draw(
    window: Arc<Window>,
    viewport_width: u32,
    delta: f64,
    running: bool,
    warm: bool,
) -> bool {
    SCENES.with_borrow_mut(|scenes| {
        let scene = scenes
            .entry(window.id())
            .or_insert_with(|| Scene::new(window.clone()));
        scene.draw(
            &window,
            viewport_width,
            if running { delta } else { 0.0 },
            warm,
        )
    })
}

pub fn release(window: Arc<Window>) {
    SCENES.with_borrow_mut(|scenes| {
        scenes.remove(&window.id());
    });
    println!("GPU renderer released");
}
