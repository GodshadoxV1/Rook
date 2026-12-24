// The game is the web page of this repository, packed into the program and shown by the web engine of the system. Only the whole Stockfish is downloaded, by the page, at the first opening
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use std::process::Command;
use tauri::{webview::NewWindowResponse, Url, WebviewUrl, WebviewWindowBuilder};

/// The pages packed with the program. Any other address belongs in a browser
fn ours(url: &Url) -> bool {
    url.scheme() == "tauri" || url.host_str() == Some("tauri.localhost")
}

fn browse(url: &Url) {
    if url.scheme() != "https" {
        return;
    }
    let program = if cfg!(target_os = "macos") {
        "open"
    } else if cfg!(windows) {
        "explorer"
    } else {
        "xdg-open"
    };
    let _ = Command::new(program).arg(url.as_str()).spawn();
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
                .title("Rook")
                .inner_size(1280.0, 860.0)
                .min_inner_size(360.0, 560.0)
                .prevent_overflow()
                .center()
                .on_navigation(|url| {
                    if !ours(url) {
                        browse(url);
                    }
                    ours(url)
                })
                .on_new_window(|url, _| {
                    if ours(&url) {
                        return NewWindowResponse::Allow;
                    }
                    browse(&url);
                    NewWindowResponse::Deny
                })
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Rook could not open its window");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_packed_pages_stay_in_the_window() {
        for (url, here) in [
            ("tauri://localhost/index.html", true),
            ("http://tauri.localhost/", true),
            ("https://github.com/nmrugg/stockfish.js", false),
            ("https://tauri.localhost.example.com/", false),
        ] {
            assert_eq!(ours(&Url::parse(url).unwrap()), here, "{url}");
        }
    }
}
