// MoonRelayApp.swift — the Moon Block Relay shrine with a real AirPod as the moon block.
// The shrine itself is the web page (three.js + Rapier); this app adds what a browser can't: the AirPod's motion.
import SwiftUI
import WebKit

@main
struct MoonRelayApp: App {
    var body: some Scene {
        WindowGroup { ShrineView().preferredColorScheme(.dark) }
    }
}

let shrineURL = URL(string: "https://koalawallaland.github.io/cymatic/mall-world/moon-relay.html?airpod=1")!

struct ShrineView: View {
    @State private var airpod = AirPodThrow()
    @State private var web: WKWebView = {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        return WKWebView(frame: .zero, configuration: config)
    }()

    var body: some View {
        ZStack(alignment: .bottom) {
            WebShrine(web: web).ignoresSafeArea(edges: .bottom)
            VStack(spacing: 8) {
                Text(airpod.status).font(.footnote).multilineTextAlignment(.center)
                Button(airpod.flatGravity == nil ? "Set flat side" : "Reset flat side") { airpod.setFlatSide() }
                    .buttonStyle(.borderedProminent).tint(.pink)
                Text("Lay the AirPod still with your “flat” side up, then tap.").font(.caption2).foregroundStyle(.secondary)
            }
            .padding(12)
            .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 16))
            .padding()
        }
        .onAppear {
            airpod.onLink = { on, msg in js("MoonRelay.linked(\(on),\(quoted(msg)))") }
            airpod.onHolding = { on in js("MoonRelay.holding(\(on))") }
            airpod.onAttitude = { q in js("MoonRelay.attitude(\(q.x),\(q.y),\(q.z),\(q.w))") }
            airpod.onLanded = { flat in js("MoonRelay.landed('\(flat ? "flat" : "round")')") }
            airpod.start()
        }
        .onDisappear { airpod.stop() }
    }

    private func js(_ call: String) {
        web.evaluateJavaScript("window.MoonRelay && \(call)", completionHandler: nil)
    }
    private func quoted(_ s: String) -> String {
        "'" + s.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "'", with: "\\'") + "'"
    }
}

struct WebShrine: UIViewRepresentable {
    let web: WKWebView
    func makeUIView(context: Context) -> WKWebView {
        web.isOpaque = false
        web.backgroundColor = .black
        web.load(URLRequest(url: shrineURL))
        return web
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
