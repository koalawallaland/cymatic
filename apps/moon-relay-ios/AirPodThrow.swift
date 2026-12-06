// AirPodThrow.swift — reads one AirPod's motion (CMHeadphoneMotionManager) and turns a toss into a moon-block face.
// Apple streams motion from one bud at a time, so a pair of blocks is two throws of the same AirPod.
// With Automatic Ear Detection on, the stream stops when the bud leaves the ear, so it must be off.
import CoreMotion
import Foundation
import Observation
import simd

@Observable
final class AirPodThrow: NSObject, CMHeadphoneMotionManagerDelegate {
    // What the shrine page needs to hear about.
    @ObservationIgnored var onLink: ((Bool, String) -> Void)?
    @ObservationIgnored var onAttitude: ((CMQuaternion) -> Void)?
    @ObservationIgnored var onHolding: ((Bool) -> Void)?
    @ObservationIgnored var onLanded: ((Bool) -> Void)?          // true = the side you set as "flat" is up

    private(set) var status = "Starting…"
    private(set) var linked = false
    private(set) var flatGravity: SIMD3<Double>? = AirPodThrow.loadFlat()

    private let manager = CMHeadphoneMotionManager()
    @ObservationIgnored private var gravity = SIMD3<Double>(0, 0, -1)
    @ObservationIgnored private var tossed = false               // a sharp jolt since the last landing
    @ObservationIgnored private var holding = false
    @ObservationIgnored private var calmSince: Date?
    @ObservationIgnored private var lastAttitudeSent = Date.distantPast

    // Tuning, in g and rad/s. A toss is a clear jolt; resting is near-still for 0.6 s.
    private let tossAccel = 0.8, tossSpin = 3.0
    private let moveAccel = 0.08, moveSpin = 0.6
    private let calmAccel = 0.04, calmSpin = 0.15, calmFor = 0.6

    func start() {
        manager.delegate = self
        guard manager.isDeviceMotionAvailable else {
            status = "This device can't read headphone motion. It needs AirPods Pro, AirPods (3rd gen or later) or AirPods Max."
            return
        }
        status = flatGravity == nil ? "Connect your AirPods, then set the flat side." : "Waiting for your AirPod…"
        manager.startDeviceMotionUpdates(to: .main) { [weak self] motion, error in
            guard let self else { return }
            if let error { self.status = "Motion error: \(error.localizedDescription)"; return }
            if let motion { self.handle(motion) }
        }
    }

    func stop() { manager.stopDeviceMotionUpdates() }

    /// Lay the AirPod still with the side you want to call "flat" facing up, then call this.
    func setFlatSide() {
        flatGravity = gravity
        UserDefaults.standard.set([gravity.x, gravity.y, gravity.z], forKey: "flatGravity")
        status = "Flat side set. Pick it up and throw it onto something soft."
        tossed = false
    }

    // MARK: CMHeadphoneMotionManagerDelegate
    func headphoneMotionManagerDidConnect(_ manager: CMHeadphoneMotionManager) {
        linked = true; onLink?(true, "AirPod linked")
    }
    func headphoneMotionManagerDidDisconnect(_ manager: CMHeadphoneMotionManager) {
        linked = false
        status = "AirPod lost. Is Automatic Ear Detection off?"
        onLink?(false, "AirPod lost. Turn off Automatic Ear Detection")
    }

    // MARK: Motion
    private func handle(_ m: CMDeviceMotion) {
        if !linked { linked = true; onLink?(true, "AirPod linked") }
        gravity = SIMD3(m.gravity.x, m.gravity.y, m.gravity.z)
        let accel = simd_length(SIMD3(m.userAcceleration.x, m.userAcceleration.y, m.userAcceleration.z))
        let spin = simd_length(SIMD3(m.rotationRate.x, m.rotationRate.y, m.rotationRate.z))
        let now = Date()

        if now.timeIntervalSince(lastAttitudeSent) > 1.0 / 30 {   // 30 Hz is plenty for the mirror
            lastAttitudeSent = now
            onAttitude?(m.attitude.quaternion)
        }
        if !holding && (accel > moveAccel || spin > moveSpin) {
            holding = true; onHolding?(true)
        }
        if accel > tossAccel || spin > tossSpin { tossed = true; calmSince = nil; return }

        guard accel < calmAccel && spin < calmSpin else { calmSince = nil; return }
        if calmSince == nil { calmSince = now }
        guard tossed, let since = calmSince, now.timeIntervalSince(since) >= calmFor else { return }

        // Landed and still: which way is up?
        tossed = false; holding = false; calmSince = nil
        guard let flat = flatGravity else { status = "Set the flat side first."; return }
        let flatUp = simd_dot(simd_normalize(gravity), simd_normalize(flat)) > 0
        status = flatUp ? "Landed flat side up." : "Landed round side up."
        onLanded?(flatUp)
    }

    private static func loadFlat() -> SIMD3<Double>? {
        guard let v = UserDefaults.standard.array(forKey: "flatGravity") as? [Double], v.count == 3 else { return nil }
        return SIMD3(v[0], v[1], v[2])
    }
}
