//! The game is the web page of this repository, shown by a Chromium that comes along: Macs left at macOS 12 have a Safari too old for the page and for Stockfish.
//! Only the whole Stockfish is downloaded, by the page, at the first opening
use cef::*;
use std::{cell::RefCell, env, fs, path::PathBuf, process::Command};

#[cfg(target_os = "macos")]
mod mac;

thread_local! {
    static WINDOW: RefCell<Option<Window>> = const { RefCell::new(None) };
}

/// The pages packed with the program. Any other address belongs in a browser
fn ours(url: &str) -> bool {
    url.starts_with("file:") || url.starts_with("about:")
}

/// Opens what is not ours in the browser of the system, and says whether it was not
fn browse(url: &str) -> bool {
    if url.starts_with("https:") {
        let _ = Command::new(if cfg!(target_os = "macos") { "open" } else { "xdg-open" }).arg(url).spawn();
    }
    !ours(url)
}

#[cfg(target_os = "macos")]
/// Asks the window to close. The program ends once Chromium has let it go
fn close() {
    WINDOW.with_borrow(|w| w.as_ref().map(|w| w.close()));
}

wrap_life_span_handler! {
    struct Life;
    impl LifeSpanHandler {
        fn on_before_popup(&self, _browser: Option<&mut Browser>, _frame: Option<&mut Frame>, _id: i32, url: Option<&CefString>, _name: Option<&CefString>, _disposition: WindowOpenDisposition, _gesture: i32, _features: Option<&PopupFeatures>, _info: Option<&mut WindowInfo>, _client: Option<&mut Option<Client>>, _settings: Option<&mut BrowserSettings>, _extra: Option<&mut Option<DictionaryValue>>, _access: Option<&mut i32>) -> i32 {
            if let Some(url) = url {
                browse(&url.to_string());
            }
            1
        }

        fn on_before_close(&self, _browser: Option<&mut Browser>) {
            quit_message_loop();
        }
    }
}

wrap_request_handler! {
    struct Requests;
    impl RequestHandler {
        fn on_before_browse(&self, _browser: Option<&mut Browser>, _frame: Option<&mut Frame>, request: Option<&mut Request>, _gesture: i32, _redirect: i32) -> i32 {
            request.is_some_and(|r| browse(&CefString::from(&r.url()).to_string())) as i32
        }
    }
}

wrap_context_menu_handler! {
    struct NoMenu;
    impl ContextMenuHandler {
        fn on_before_context_menu(&self, _browser: Option<&mut Browser>, _frame: Option<&mut Frame>, _params: Option<&mut ContextMenuParams>, model: Option<&mut MenuModel>) {
            model.map(|m| m.clear());
        }
    }
}

// the account, when it is saved in a file: the system asks where
wrap_download_handler! {
    struct Downloads;
    impl DownloadHandler {
        fn on_before_download(&self, _browser: Option<&mut Browser>, _item: Option<&mut DownloadItem>, name: Option<&CefString>, callback: Option<&mut BeforeDownloadCallback>) -> i32 {
            callback.map(|c| c.cont(name, 1));
            1
        }
    }
}

wrap_client! {
    struct Game;
    impl Client {
        fn life_span_handler(&self) -> Option<LifeSpanHandler> {
            Some(Life::new())
        }
        fn request_handler(&self) -> Option<RequestHandler> {
            Some(Requests::new())
        }
        fn context_menu_handler(&self) -> Option<ContextMenuHandler> {
            Some(NoMenu::new())
        }
        fn download_handler(&self) -> Option<DownloadHandler> {
            Some(Downloads::new())
        }
    }
}

wrap_browser_view_delegate! {
    struct Page {
        style: RuntimeStyle, // the macro wants a field
    }
    impl ViewDelegate {}
    impl BrowserViewDelegate {
        fn browser_runtime_style(&self) -> RuntimeStyle {
            self.style
        }
    }
}

wrap_window_delegate! {
    struct Frames {
        page: RefCell<Option<BrowserView>>,
    }
    impl ViewDelegate {
        fn minimum_size(&self, _view: Option<&mut View>) -> Size {
            Size { width: 380, height: 560 }
        }
    }
    impl PanelDelegate {}
    impl WindowDelegate {
        fn initial_bounds(&self, _window: Option<&mut Window>) -> Rect {
            let room = display_get_primary().map(|d| d.work_area()).unwrap_or(Rect { x: 0, y: 0, width: 1280, height: 860 }); // the screen, less its bars
            let (width, height) = (room.width.min(1280), room.height.min(860));
            Rect { x: room.x + (room.width - width) / 2, y: room.y + (room.height - height) / 2, width, height }
        }

        fn on_window_created(&self, window: Option<&mut Window>) {
            let Some(window) = window else { return };
            window.set_title(Some(&"Rook".into()));
            if let Some(page) = self.page.borrow().as_ref() {
                window.add_child_view(Some(&mut View::from(page)));
                window.show();
                page.request_focus();
            }
            WINDOW.set(Some(window.clone()));
        }

        fn on_window_destroyed(&self, _window: Option<&mut Window>) {
            WINDOW.set(None);
            self.page.replace(None);
        }

        fn can_close(&self, _window: Option<&mut Window>) -> i32 {
            self.page.borrow().as_ref().and_then(|p| p.browser()).and_then(|b| b.host()).map_or(1, |h| h.try_close_browser())
        }

        fn window_runtime_style(&self) -> RuntimeStyle {
            RuntimeStyle::ALLOY // the page alone, without the bars of a browser
        }
    }
}

wrap_browser_process_handler! {
    struct Start;
    impl BrowserProcessHandler {
        fn on_context_initialized(&self) {
            let url = format!("file://{}/index.html", pages().display()).replace(' ', "%20");
            let page = browser_view_create(Some(&mut Game::new()), Some(&url.as_str().into()), Some(&BrowserSettings::default()), None, None, Some(&mut Page::new(RuntimeStyle::ALLOY)));
            window_create_top_level(Some(&mut Frames::new(RefCell::new(page))));
        }

        /// Opened twice: the first one comes to the front, the second ends by itself
        fn on_already_running_app_relaunch(&self, _line: Option<&mut CommandLine>, _folder: Option<&CefString>) -> i32 {
            WINDOW.with_borrow(|w| w.as_ref().map(|w| w.activate()));
            1
        }
    }
}

wrap_app! {
    struct Rook;
    impl App {
        fn on_before_command_line_processing(&self, _kind: Option<&CefString>, line: Option<&mut CommandLine>) {
            let Some(line) = line else { return };
            // no welcome dialog of the browser. And macOS would ask for the password of the session, for cookies the game has not
            for name in ["no-first-run", "use-mock-keychain", "disable-component-update"] {
                line.append_switch(Some(&name.into()));
            }
            // this Chromium would call Google at each start: the game only gets its site, for the whole Stockfish, and what an online game needs, the broker and what lets two devices reach each other
            let rules = ["MAP * ~NOTFOUND", "EXCLUDE godshadoxv1.github.io", "EXCLUDE 0.peerjs.com", "EXCLUDE stun.l.google.com", "EXCLUDE turn.evan-brass.net"].join(", ");
            line.append_switch_with_value(Some(&"host-resolver-rules".into()), Some(&rules.as_str().into()));
        }

        fn browser_process_handler(&self) -> Option<BrowserProcessHandler> {
            Some(Start::new())
        }
    }
}

/// Contents/Resources/pages in the program. ROOK_PAGES is for trying it elsewhere
fn pages() -> PathBuf {
    env::var_os("ROOK_PAGES").map(PathBuf::from).unwrap_or_else(|| env::current_exe().unwrap().parent().unwrap().join("../Resources/pages").canonicalize().expect("the pages are missing"))
}

/// Where the game in progress, the accounts and the settings are kept. What the program in Java had kept, which this one replaces, is taken over
fn data() -> PathBuf {
    let home = PathBuf::from(env::var_os("HOME").expect("no HOME"));
    let all = home.join(if cfg!(target_os = "macos") { "Library/Application Support" } else { ".local/share" });
    let (data, java) = (all.join("io.github.godshadoxv1.rook.ancien"), all.join("io.github.godshadoxv1.rook.java"));
    let (before, now) = (java.join("jeu"), data.join("jeu"));
    fs::create_dir_all(&data).expect("no folder for the game");
    if !now.exists() && before.join("Local Storage").exists() && fs::create_dir(&now).is_ok() {
        let _ = fs::rename(before, now.join("Default")); // its Chromium, 116, had no folder of that name yet
    }
    data
}

fn main() {
    #[cfg(target_os = "macos")]
    let _chromium = {
        let chromium = library_loader::LibraryLoader::new(&env::current_exe().unwrap(), false);
        assert!(chromium.load());
        chromium
    };
    api_hash(sys::CEF_API_VERSION_LAST, 0);
    #[cfg(target_os = "macos")]
    mac::application();

    let args = args::Args::new();
    let mut app = Rook::new();
    let code = execute_process(Some(args.as_main_args()), Some(&mut app), std::ptr::null_mut());
    if code >= 0 {
        std::process::exit(code); // one of the processes of Chromium, on Linux. A Mac has aide.rs for them
    }
    let data = data();
    let folder = data.join("jeu");
    let settings = Settings {
        no_sandbox: cfg!(target_os = "linux") as i32,
        root_cache_path: folder.to_str().unwrap().into(),
        cache_path: folder.to_str().unwrap().into(),
        log_file: data.join("chromium.log").to_str().unwrap().into(),
        log_severity: LogSeverity::ERROR,
        locale: "fr".into(),
        background_color: 0xff0c0d10,
        ..Default::default()
    };
    if initialize(Some(args.as_main_args()), Some(&settings), Some(&mut app), std::ptr::null_mut()) != 1 {
        std::process::exit(get_exit_code()); // already open
    }
    #[cfg(target_os = "macos")]
    mac::menus();
    run_message_loop();
    shutdown();
}

#[cfg(test)]
mod tests {
    use super::ours;

    #[test]
    fn only_the_packed_pages_stay_in_the_window() {
        for (url, here) in [("file:///Applications/Rook.app/Contents/Resources/pages/index.html", true), ("https://github.com/official-stockfish/Stockfish", false), ("http://file:80/", false)] {
            assert_eq!(ours(url), here, "{url}");
        }
    }
}
