// The game is the web page of this repository, packed into the program and shown by the web engine of iOS
import UIKit
import WebKit

let site = "https://godshadoxv1.github.io/rook/"
let kinds = ["html": "text/html", "js": "text/javascript", "svg": "image/svg+xml", "webp": "image/webp", "png": "image/png", "woff2": "font/woff2", "txt": "text/plain"]

/// Gives the pages packed with the program under rook://app/
final class Pages: NSObject, WKURLSchemeHandler {
    func webView(_ view: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!, root = Bundle.main.bundleURL.appendingPathComponent("pages").standardizedFileURL
        let file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            return task.didFailWithError(URLError(.fileDoesNotExist))
        }
        let head = ["Content-Type": (kinds[file.pathExtension] ?? "application/octet-stream") + "; charset=utf-8", "Content-Length": "\(data.count)"]
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: head)!)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ view: WKWebView, stop task: WKURLSchemeTask) {} // each answer is given whole, at once: there is nothing to stop
}

final class Game: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private var web: WKWebView!

    override func loadView() {
        let setup = WKWebViewConfiguration()
        setup.setURLSchemeHandler(Pages(), forURLScheme: "rook")
        setup.userContentController.add(self, name: "save")
        setup.userContentController.addUserScript(WKUserScript(source: "window.RookApp={save:(name,text)=>webkit.messageHandlers.save.postMessage([name,text])}", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: .zero, configuration: setup)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.scrollView.contentInsetAdjustmentBehavior = .never // the page leaves by itself the room of the notch
        web.isOpaque = false // until the page is there: no white flash
        web.backgroundColor = UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 0.09, green: 0.09, blue: 0.12, alpha: 1) : UIColor(red: 0.91, green: 0.92, blue: 0.95, alpha: 1) }
        view = web
        web.load(URLRequest(url: URL(string: "rook://app/index.html")!))
    }

    /// A view one can see through is mixed with what lies behind it at every image: that is work for nothing once the page fills it
    func webView(_ view: WKWebView, didCommit navigation: WKNavigation!) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { view.isOpaque = true }
    }

    /// Any address but the packed pages belongs in Safari
    func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url, action.targetFrame != nil else { return decisionHandler(.allow) } // a new window: below
        if url.scheme == "https" { UIApplication.shared.open(url) }
        decisionHandler(["rook", "about", "blob"].contains(url.scheme) ? .allow : .cancel)
    }

    /// The licences would take the place of the game, with no button to come back: Safari shows those of the site
    func webView(_ view: WKWebView, createWebViewWith setup: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url {
            if url.scheme == "https" { UIApplication.shared.open(url) }
            if url.scheme == "rook", let same = URL(string: site + url.path.dropFirst()) { UIApplication.shared.open(same) }
        }
        return nil
    }

    func webViewWebContentProcessDidTerminate(_ view: WKWebView) {
        view.reload() // iOS takes the memory back when it wants to. The game is saved at each move
    }

    /// Called by the page: the account, to be sent by AirDrop or kept in a file
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let said = message.body as? [String], said.count == 2 else { return }
        let file = FileManager.default.temporaryDirectory.appendingPathComponent((said[0] as NSString).lastPathComponent)
        guard (try? said[1].write(to: file, atomically: true, encoding: .utf8)) != nil else { return }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view // an iPad wants to know where it comes from
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        present(sheet, animated: true)
    }

    #if ESSAI
    /// For the simulator: plays essai.js in the page, and says what it gives
    func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) {
        let script = try! String(contentsOf: Bundle.main.url(forResource: "essai", withExtension: "js")!, encoding: .utf8)
        view.callAsyncJavaScript(script, arguments: [:], in: nil, in: .page) { result in
            switch result {
            case .success(let said): print("ESSAI \(said)")
            case .failure(let error): print("ESSAI KO \(error)")
            }
            fflush(stdout)
            // then lying down, as the simulator cannot be turned from outside
            if #available(iOS 16, *) { view.window?.windowScene?.requestGeometryUpdate(.iOS(interfaceOrientations: .landscapeRight)) }
            DispatchQueue.main.asyncAfter(deadline: .now() + 4) {
                view.evaluateJavaScript("[innerWidth, innerHeight, outerWidth, screen.width, document.querySelector('[name=viewport]').content, document.documentElement.scrollHeight].join(' ')") { said, _ in
                    print("COUCHE \(said ?? "?")")
                    fflush(stdout)
                }
            }
        }
    }
    #endif
}

@main
final class Rook: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        window = UIWindow(frame: UIScreen.main.bounds)
        window!.rootViewController = Game()
        window!.makeKeyAndVisible()
        return true
    }
}
