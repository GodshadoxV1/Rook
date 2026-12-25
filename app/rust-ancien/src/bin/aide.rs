//! What Chromium starts beside the program on a Mac, to draw and to reach the network, each closed in its sandbox
fn main() {
    let args = cef::args::Args::new();
    #[cfg(target_os = "macos")]
    let _closed = {
        let mut sandbox = cef::sandbox::Sandbox::new();
        sandbox.initialize(args.as_main_args());
        let chromium = cef::library_loader::LibraryLoader::new(&std::env::current_exe().unwrap(), true);
        assert!(chromium.load());
        (chromium, sandbox) // Chromium goes away first
    };
    cef::api_hash(cef::sys::CEF_API_VERSION_LAST, 0);
    std::process::exit(cef::execute_process(Some(args.as_main_args()), None, std::ptr::null_mut()));
}
