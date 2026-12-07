mod frame;

use frame::FramePresenter;
use std::{
    env,
    error::Error,
    io,
    num::NonZeroU32,
    rc::Rc,
    time::{Duration, Instant},
};
use winit::{
    application::ApplicationHandler,
    dpi::{LogicalSize, PhysicalSize},
    event::WindowEvent,
    event_loop::{ActiveEventLoop, ControlFlow, EventLoop},
    window::{Window, WindowId},
};

pub fn show_scene() -> f64 {
    match run_window() {
        Ok(()) => 42.0,
        Err(error) => {
            eprintln!("Skia window probe failed: {error}");
            1.0
        }
    }
}

fn run_window() -> Result<(), Box<dyn Error>> {
    let deadline = env::args_os()
        .any(|arg| arg == "--smoke")
        .then(|| Instant::now() + Duration::from_secs(10));
    let event_loop = EventLoop::new()?;
    let mut app = App {
        view: None,
        deadline,
        error: None,
        presented: false,
    };
    event_loop.run_app(&mut app)?;
    if let Some(error) = app.error {
        return Err(error);
    }
    if !app.presented {
        return Err(io::Error::other("window closed before a Skia frame was presented").into());
    }
    Ok(())
}

struct App {
    view: Option<(Rc<Window>, FramePresenter)>,
    deadline: Option<Instant>,
    error: Option<Box<dyn Error>>,
    presented: bool,
}

impl App {
    fn open(event_loop: &ActiveEventLoop) -> Result<(Rc<Window>, FramePresenter), Box<dyn Error>> {
        let window = Rc::new(
            event_loop.create_window(
                Window::default_attributes()
                    .with_title("Jayess Skia")
                    .with_inner_size(LogicalSize::new(640, 360))
                    .with_max_inner_size(PhysicalSize::new(2048, 2048)),
            )?,
        );
        let surface = FramePresenter::new(window.clone())?;
        window.request_redraw();
        Ok((window, surface))
    }

    fn fail(&mut self, event_loop: &ActiveEventLoop, error: Box<dyn Error>) {
        self.error = Some(error);
        event_loop.exit();
    }
}

impl ApplicationHandler for App {
    fn resumed(&mut self, event_loop: &ActiveEventLoop) {
        if self.view.is_some() {
            return;
        }
        match Self::open(event_loop) {
            Ok(view) => self.view = Some(view),
            Err(error) => self.fail(event_loop, error),
        }
        if let Some(deadline) = self.deadline {
            event_loop.set_control_flow(ControlFlow::WaitUntil(deadline));
        }
    }

    fn window_event(
        &mut self,
        event_loop: &ActiveEventLoop,
        window_id: WindowId,
        event: WindowEvent,
    ) {
        let Some((window, surface)) = &mut self.view else {
            return;
        };
        if window.id() != window_id {
            return;
        }
        match event {
            WindowEvent::CloseRequested => event_loop.exit(),
            WindowEvent::Resized(_) | WindowEvent::ScaleFactorChanged { .. } => {
                window.request_redraw()
            }
            WindowEvent::RedrawRequested => {
                let size = window.inner_size();
                let (Some(width), Some(height)) =
                    (NonZeroU32::new(size.width), NonZeroU32::new(size.height))
                else {
                    return;
                };
                if let Err(error) = surface.present(width, height) {
                    self.fail(event_loop, error);
                    return;
                }
                self.presented = true;
                if self.deadline.is_some() {
                    event_loop.exit();
                }
            }
            _ => {}
        }
    }

    fn about_to_wait(&mut self, event_loop: &ActiveEventLoop) {
        if self
            .deadline
            .is_some_and(|deadline| Instant::now() >= deadline)
        {
            self.fail(
                event_loop,
                io::Error::other("timed out waiting for a Skia frame").into(),
            );
        }
    }
}
