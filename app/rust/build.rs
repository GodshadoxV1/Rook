use std::{fs, path::Path};

/// The pages of the site, gathered in one folder: Tauri packs a folder as it is, and nothing else of the repository
fn main() {
    let (site, pages) = (Path::new("../.."), Path::new("pages"));
    let mut names = vec![
        "index.html",
        "stockfish.js",
        "stockfish-licence.txt",
        "mesure.js",
        "inter.woff2",
        "inter-licence.txt",
        "dessins-licences.txt",
        "dessins-agpl.txt",
        "icon-64.png",
        "icon-180.png",
        "marbre/plateau.webp",
    ]
    .into_iter()
    .map(String::from)
    .collect::<Vec<_>>();
    for set in ["marbre"] {
        for side in ["w", "b"] {
            names.extend("pnbrqk".chars().map(|kind| format!("{set}/{side}{kind}.webp")));
        }
        fs::create_dir_all(pages.join(set)).expect("no folder for the pages");
    }
    fs::create_dir_all(pages.join("tetes")).expect("no folder for the pages");
    println!("cargo:rerun-if-changed={}", site.join("tetes").display());
    for face in fs::read_dir(site.join("tetes")).expect("no faces") {
        let name = face.expect("no face").file_name().into_string().expect("a plain name");
        names.push(format!("tetes/{name}"));
    }
    for name in names {
        let from = site.join(&name);
        println!("cargo:rerun-if-changed={}", from.display());
        fs::copy(&from, pages.join(&name)).unwrap_or_else(|e| panic!("{name}: {e}"));
    }
    tauri_build::build()
}
