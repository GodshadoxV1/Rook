//! What macOS asks of a program that holds a Chromium: an application of its own kind, and the menus, without which ⌘Q, ⌘C and ⌘V do nothing
use cef::application_mac::{CefAppProtocol, CrAppControlProtocol, CrAppProtocol};
use objc2::{
    DefinedClass, MainThreadMarker, MainThreadOnly, define_class, extern_methods, msg_send,
    rc::Retained,
    runtime::{AnyObject, Bool, Sel},
    sel,
};
use objc2_app_kit::{NSApplication, NSEvent, NSEventModifierFlags, NSMenu, NSMenuItem};
use objc2_foundation::{NSObjectProtocol, NSString};
use std::cell::Cell;

define_class!(
    #[unsafe(super(NSApplication))]
    #[ivars = Cell<Bool>]
    pub struct RookApplication;

    unsafe impl NSObjectProtocol for RookApplication {}

    impl RookApplication {
        #[unsafe(method(sendEvent:))]
        unsafe fn send_event(&self, event: &NSEvent) {
            let before = self.ivars().replace(Bool::YES);
            let _: () = unsafe { msg_send![super(self), sendEvent: event] };
            self.ivars().set(before);
        }

        /// The usual one ends the program at once, before Chromium has written the game
        #[unsafe(method(terminate:))]
        unsafe fn terminate(&self, _sender: Option<&AnyObject>) {
            crate::close();
        }
    }

    unsafe impl CrAppProtocol for RookApplication {
        #[unsafe(method(isHandlingSendEvent))]
        unsafe fn is_handling_send_event(&self) -> Bool {
            self.ivars().get()
        }
    }

    unsafe impl CrAppControlProtocol for RookApplication {
        #[unsafe(method(setHandlingSendEvent:))]
        unsafe fn set_handling_send_event(&self, handling: Bool) {
            self.ivars().set(handling);
        }
    }

    unsafe impl CefAppProtocol for RookApplication {}
);

impl RookApplication {
    extern_methods! {
        #[unsafe(method(sharedApplication))]
        fn shared() -> Retained<Self>;
    }
}

/// Before anything of Chromium, which would make an application of the usual kind
pub fn application() {
    RookApplication::shared();
}

pub fn menus() {
    let main = MainThreadMarker::new().expect("the menus belong to the main thread");
    let bar = NSMenu::new(main);
    let shift = NSEventModifierFlags::Command | NSEventModifierFlags::Shift;
    let command = NSEventModifierFlags::Command;
    let all: [(&str, &[(&str, Sel, &str, NSEventModifierFlags)]); 3] = [
        ("Rook", &[
            ("Masquer Rook", sel!(hide:), "h", command),
            ("Quitter Rook", sel!(terminate:), "q", command),
        ]),
        ("Édition", &[
            ("Annuler", sel!(undo:), "z", command),
            ("Rétablir", sel!(redo:), "z", shift),
            ("Couper", sel!(cut:), "x", command),
            ("Copier", sel!(copy:), "c", command),
            ("Coller", sel!(paste:), "v", command),
            ("Tout sélectionner", sel!(selectAll:), "a", command),
        ]),
        ("Fenêtre", &[
            ("Placer dans le Dock", sel!(performMiniaturize:), "m", command),
            ("Fermer", sel!(performClose:), "w", command),
        ]),
    ];
    for (title, items) in all {
        let menu = NSMenu::initWithTitle(NSMenu::alloc(main), &NSString::from_str(title));
        for (name, action, key, modifiers) in items {
            let item = unsafe {
                NSMenuItem::initWithTitle_action_keyEquivalent(NSMenuItem::alloc(main), &NSString::from_str(name), Some(*action), &NSString::from_str(key))
            };
            item.setKeyEquivalentModifierMask(*modifiers);
            menu.addItem(&item);
        }
        let place = NSMenuItem::new(main);
        place.setSubmenu(Some(&menu));
        bar.addItem(&place);
    }
    RookApplication::shared().setMainMenu(Some(&bar));
}
