// Clue penceresi: yerel sunucuyu başlatır, sayfayı gösterir, kapanınca sunucuyu durdurur.
import Cocoa
import WebKit
import UniformTypeIdentifiers

let gomuluKok = Bundle.main.resourceURL?.appendingPathComponent("app").path
let kok = [gomuluKok, Bundle.main.object(forInfoDictionaryKey: "DefterKok") as? String]
    .compactMap { $0 }
    .first { FileManager.default.fileExists(atPath: $0 + "/server.mjs") } ?? (gomuluKok ?? "")
let gomuluNode = Bundle.main.object(forInfoDictionaryKey: "DefterNode") as? String
let port = 8791
let gunluk = NSHomeDirectory() + "/Library/Logs/Clue.log"

// ---------- dil: metinler sayfayla ortak, public/diller/<kod>.json ----------
let dilKlasoru = kok + "/public/diller"
let diller = ((try? FileManager.default.contentsOfDirectory(atPath: dilKlasoru)) ?? []).filter { $0.hasSuffix(".json") }.map { String($0.dropLast(5)) }.sorted()
func metinOku(_ k: String) -> [String: Any] {
    guard let d = FileManager.default.contents(atPath: "\(dilKlasoru)/\(k).json") else { return [:] }
    return (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] ?? [:]
}
func sistemDili() -> String {
    func taban(_ x: String) -> String { String(x.lowercased().split(separator: "-").first ?? "") }
    for t in Locale.preferredLanguages { if let d = diller.first(where: { $0.lowercased() == t.lowercased() }) ?? diller.first(where: { taban($0) == taban(t) }) { return d } }
    return "en"
}
let ingilizce = metinOku("en")
var dil = UserDefaults.standard.string(forKey: "dil") ?? sistemDili()     // sayfa hangi dildeyse son bildirdiği
var metinler = metinOku(dil)
var tema = UserDefaults.standard.string(forKey: "tema") ?? ""     // sayfanın son bildirdiği: light, dark, boşsa sistem
func cevir(_ k: String) -> String { metinler[k] as? String ?? ingilizce[k] as? String ?? k }

func nodeBul() -> String? {
    let fm = FileManager.default
    let ev = NSHomeDirectory()
    let nvm = ev + "/.nvm/versions/node"
    let surumler = ((try? fm.contentsOfDirectory(atPath: nvm)) ?? []).sorted { $0.compare($1, options: .numeric) == .orderedDescending }.map { "\(nvm)/\($0)/bin/node" }
    let yol = (ProcessInfo.processInfo.environment["PATH"] ?? "").split(separator: ":").map { "\($0)/node" }
    let adaylar = [Bundle.main.resourceURL?.appendingPathComponent("node").path, gomuluNode].compactMap { $0 }.filter { !$0.isEmpty }
        + surumler
        + ["/opt/homebrew/bin/node", "/usr/local/bin/node", ev + "/.volta/bin/node", ev + "/.fnm/current/bin/node", ev + "/.local/share/mise/shims/node", ev + "/.asdf/shims/node"]
        + yol
    return adaylar.first { fm.isExecutableFile(atPath: $0) }
}

final class Uygulama: NSObject, NSApplicationDelegate, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler, NSToolbarDelegate, NSWindowDelegate, NSMenuItemValidation {
    var pencere: NSWindow!, web: WKWebView!, sunucu: Process?
    var ogeler: [String: NSToolbarItem] = [:], hal: [String: Any] = [:]

    func applicationDidFinishLaunching(_ n: Notification) {
        menu(); temaUygula()
        let ayar = WKWebViewConfiguration(); ayar.userContentController.add(self, name: "defter")
        web = WKWebView(frame: .zero, configuration: ayar)
        web.uiDelegate = self; web.navigationDelegate = self
        web.setValue(false, forKey: "drawsBackground"); web.underPageBackgroundColor = .clear
        web.allowsBackForwardNavigationGestures = true
        pencere = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1400, height: 880), styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView], backing: .buffered, defer: false)
        pencere.title = "Clue"; pencere.titlebarAppearsTransparent = true; pencere.titlebarSeparatorStyle = .none
        pencere.minSize = NSSize(width: 900, height: 600); pencere.delegate = self
        let cubuk = NSToolbar(identifier: "defter"); cubuk.delegate = self; cubuk.displayMode = .iconOnly; cubuk.allowsUserCustomization = false
        pencere.toolbar = cubuk; pencere.toolbarStyle = .unified
        let cam = NSVisualEffectView(); cam.material = .sidebar; cam.blendingMode = .behindWindow; cam.state = .followsWindowActiveState
        pencere.contentView = cam; web.frame = cam.bounds; web.autoresizingMask = [.width, .height]; cam.addSubview(web)
        pencere.center(); pencere.setFrameAutosaveName("defter"); pencere.makeKeyAndOrderFront(nil)
        baslat(); yukle(Date())
        NSApp.activate(ignoringOtherApps: true)
    }
    // ---------- araç çubuğu: düğmeler sayfadaki window.defter(...) işlevini çağırır ----------
    let dugmeler: [(id: String, simge: String, metin: String)] = [("yan", "sidebar.leading", "sidebar"), ("geri", "chevron.left", "back"), ("ileri", "chevron.right", "forward"), ("ara", "magnifyingglass", "searchShortcut"), ("yeni", "square.and.pencil", "newFileShortcut"), ("terminal", "terminal", "terminalShortcut"), ("sohbet", "bubble.left.and.text.bubble.right", "macAskTooltip")]
    func toolbarAllowedItemIdentifiers(_ t: NSToolbar) -> [NSToolbarItem.Identifier] { toolbarDefaultItemIdentifiers(t) }
    func toolbarDefaultItemIdentifiers(_ t: NSToolbar) -> [NSToolbarItem.Identifier] { ["yan", "geri", "ileri"].map { .init($0) } + [.flexibleSpace] + ["ara", "yeni"].map { .init($0) } + [.space, .init("terminal"), .init("sohbet")] }
    func toolbar(_ t: NSToolbar, itemForItemIdentifier k: NSToolbarItem.Identifier, willBeInsertedIntoToolbar w: Bool) -> NSToolbarItem? {
        guard let d = dugmeler.first(where: { $0.id == k.rawValue }) else { return nil }
        let o = NSToolbarItem(itemIdentifier: k)
        adla(o, d.simge, cevir(d.metin)); o.isBordered = true
        o.target = self; o.action = #selector(dugme(_:)); o.autovalidates = false; o.isNavigational = ["yan", "geri", "ileri"].contains(d.id)
        ogeler[d.id] = o; return o
    }
    func adla(_ o: NSToolbarItem, _ simge: String, _ ad: String) { o.image = NSImage(systemSymbolName: simge, accessibilityDescription: ad); o.label = ad; o.toolTip = ad }
    func dilDegisti(_ k: String) {
        guard k != dil, diller.contains(k) else { return }
        dil = k; metinler = metinOku(k); UserDefaults.standard.set(k, forKey: "dil"); menu()
        for d in dugmeler { if let o = ogeler[d.id] { adla(o, d.simge, cevir(d.metin)) } }
    }
    // pencerenin camı ve menüler sayfadaki seçimi izler, seçim yoksa sistemi
    func temaUygula() { NSApp.appearance = ["light": NSAppearance.Name.aqua, "dark": .darkAqua][tema].flatMap { NSAppearance(named: $0) } }
    func temaDegisti(_ k: String) {
        guard k != tema else { return }
        tema = k; UserDefaults.standard.set(k, forKey: "tema"); temaUygula()
    }
    @objc func dugme(_ o: NSToolbarItem) { cagir(o.itemIdentifier.rawValue) }
    @objc func menuden(_ o: NSMenuItem) { cagir(o.representedObject as! String) }
    func cagir(_ ne: String) { web.evaluateJavaScript("window.defter && window.defter('\(ne)')") }
    func validateMenuItem(_ o: NSMenuItem) -> Bool { (o.representedObject as? String).map { hal[$0] as? Bool ?? true } ?? true }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.host == "localhost", let h = m.body as? [String: Any] else { return }
        if let k = h["dil"] as? String { dilDegisti(k) }
        if let k = h["tema"] as? String { temaDegisti(k) }
        hal = h; pencere.title = h["baslik"] as? String ?? "Clue"; pencere.subtitle = h["alt"] as? String ?? ""
        for (k, o) in ogeler { o.isEnabled = h[k] as? Bool ?? true }
        olc()
    }
    // araç çubuğunun boyu: sayfa altından başlar
    func olc() { let y = pencere.frame.height - pencere.contentLayoutRect.height; web.evaluateJavaScript("document.documentElement.style.setProperty('--tb','\(Int(max(8, y)))px')") }
    func windowDidResize(_ n: Notification) { olc() }
    func windowDidEnterFullScreen(_ n: Notification) { olc() }
    func windowDidExitFullScreen(_ n: Notification) { olc() }

    func baslat() {
        guard let node = nodeBul() else { return }
        let p = Process(); p.executableURL = URL(fileURLWithPath: node)
        p.arguments = [kok + "/server.mjs"]; p.currentDirectoryURL = URL(fileURLWithPath: kok)
        FileManager.default.createFile(atPath: gunluk, contents: nil)
        if let f = FileHandle(forWritingAtPath: gunluk) { p.standardOutput = f; p.standardError = f }
        try? p.run(); sunucu = p      // port doluysa kendisi kapanır, açık olan sunucu kullanılır
    }
    func yukle(_ ilk: Date) {
        let u = URL(string: "http://localhost:\(port)/?mac=1")!
        var r = URLRequest(url: u); r.timeoutInterval = 2
        URLSession.shared.dataTask(with: r) { _, y, _ in DispatchQueue.main.async {
            if (y as? HTTPURLResponse)?.statusCode == 200 { self.web.load(URLRequest(url: u)) }
            else if Date().timeIntervalSince(ilk) < 60 { DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.yukle(ilk) } }
            else { self.web.loadHTMLString("<body style='font:15px -apple-system;padding:80px;color:gray'>\(cevir("macFailed"))<br>\(cevir("macDetails").replacingOccurrences(of: "{log}", with: gunluk))</body>", baseURL: nil) }
        } }.resume()
    }
    func applicationWillTerminate(_ n: Notification) { sunucu?.terminate() }
    func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }
    // dış bağlantılar tarayıcıda açılır
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url, ["http", "https", "mailto"].contains(u.scheme ?? "") { NSWorkspace.shared.open(u) }
        return nil
    }
    // sayfadaki "Resim seç" düğmesi
    func webView(_ w: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler h: @escaping ([URL]?) -> Void) {
        let o = NSOpenPanel(); o.allowedContentTypes = [.image]; o.prompt = cevir("macChoose")
        o.beginSheetModal(for: pencere) { h($0 == .OK ? o.urls : nil) }
    }
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler h: @escaping (WKNavigationActionPolicy) -> Void) {
        h(a.request.url?.host == "localhost" || a.request.url?.scheme == "about" ? .allow : .cancel)
    }
    func menu() {
        let ana = NSMenu()
        func ekle(_ ad: String, _ o: [(String, Selector, String)]) {
            let ust = NSMenuItem(), m = NSMenu(title: ad); ust.submenu = m; ana.addItem(ust)
            for (b, s, k) in o { m.addItem(NSMenuItem(title: b, action: s, keyEquivalent: k)) }
        }
        func sayfa(_ m: NSMenu, _ b: String, _ ne: String, _ k: String, _ mod: NSEvent.ModifierFlags = .command) {
            let o = NSMenuItem(title: b, action: #selector(menuden(_:)), keyEquivalent: k); o.keyEquivalentModifierMask = mod; o.target = self; o.representedObject = ne; m.addItem(o)
        }
        ekle("Clue", [(cevir("macAbout"), #selector(NSApplication.orderFrontStandardAboutPanel(_:)), ""), (cevir("macHide"), #selector(NSApplication.hide(_:)), "h"), (cevir("macQuit"), #selector(NSApplication.terminate(_:)), "q")])
        ekle(cevir("macFile"), []); sayfa(ana.items[1].submenu!, cevir("macNewFile"), "yeni", "n")
        ana.items[1].submenu!.addItem(.separator()); ana.items[1].submenu!.addItem(NSMenuItem(title: cevir("macClose"), action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w"))
        ekle(cevir("macEdit"), [(cevir("macUndo"), Selector(("undo:")), "z"), (cevir("macRedo"), Selector(("redo:")), "Z"), (cevir("macCut"), #selector(NSText.cut(_:)), "x"), (cevir("macCopy"), #selector(NSText.copy(_:)), "c"), (cevir("macPaste"), #selector(NSText.paste(_:)), "v"), (cevir("macSelectAll"), #selector(NSText.selectAll(_:)), "a")])
        ekle(cevir("macGo"), []); let g = ana.items[3].submenu!
        sayfa(g, cevir("macSearch"), "ara", "k"); g.addItem(.separator()); sayfa(g, cevir("overview"), "genel", "1"); sayfa(g, cevir("map"), "harita", "2"); g.addItem(.separator()); sayfa(g, cevir("back"), "geri", "["); sayfa(g, cevir("forward"), "ileri", "]")
        ekle(cevir("macView"), [(cevir("macReload"), #selector(WKWebView.reload(_:)), "r"), (cevir("macFullScreen"), #selector(NSWindow.toggleFullScreen(_:)), "f")]); let v = ana.items[4].submenu!
        v.items[1].keyEquivalentModifierMask = [.command, .control]; v.addItem(.separator())
        sayfa(v, cevir("macSidebar"), "yan", "s", [.command, .control]); sayfa(v, cevir("macAskClaude"), "sohbet", "c", [.command, .option]); sayfa(v, cevir("macTerminal"), "terminal", "`", [.control]); sayfa(v, cevir("shortcuts"), "kisayol", "")
        // seçim sayfada saklanır, sayfa yenilenince menüler de değişir
        let dm = NSMenu(title: cevir("language")), du = NSMenuItem(title: cevir("language"), action: nil, keyEquivalent: ""); du.submenu = dm; v.addItem(.separator()); v.addItem(du)
        sayfa(dm, cevir("systemLanguage"), "dil:", ""); dm.addItem(.separator())
        for k in diller { sayfa(dm, Locale(identifier: k).localizedString(forIdentifier: k)?.localizedCapitalized ?? k, "dil:" + k, "") }
        ekle(cevir("macWindow"), [(cevir("macMinimize"), #selector(NSWindow.performMiniaturize(_:)), "m"), (cevir("macZoom"), #selector(NSWindow.performZoom(_:)), "")]); NSApp.windowsMenu = ana.items[5].submenu
        NSApp.mainMenu = ana
    }
}
let app = NSApplication.shared, d = Uygulama()
app.delegate = d; app.setActivationPolicy(.regular); app.run()
