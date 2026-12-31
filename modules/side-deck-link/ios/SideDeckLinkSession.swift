import Foundation
import Network
import Security

enum SideDeckLinkError: LocalizedError {
    case invalidPairing
    case macNotFound
    case notConnected
    case timeout
    case remote(String)
    case failed(String)

    var errorDescription: String? {
        switch self {
        case .invalidPairing:
            return "That QR code is not a SideDeck pairing code."
        case .macNotFound:
            return "No SideDeck Companion was found on this Wi-Fi network."
        case .notConnected:
            return "Connect to the Mac first."
        case .timeout:
            return "The Mac did not respond in time."
        case .remote(let message):
            return message
        case .failed(let message):
            return message
        }
    }
}

final class SideDeckLinkSession: @unchecked Sendable {
    private let queue = DispatchQueue(label: "app.sidedeck.link")
    private var browser: NWBrowser?
    private var connection: NWConnection?
    private var buffer = FrameBuffer()
    private var waiters: [(MessageType, CheckedContinuation<Message, Error>)] = []

    func connect(pairingJSON: String, deviceId: String) async throws -> [String: Any] {
        let pairing = try PairingPayload.parse(pairingJSON)
        let endpoint = try await findMac()
        try await open(endpoint: endpoint, pairing: pairing)
        try await send(
            Message(
                id: UUID().uuidString,
                type: .hello,
                payload: .hello(HelloPayload(deviceId: deviceId, appVersion: "0.1.0", isPro: false))
            )
        )
        let welcome = try await receive(until: .welcome)
        guard case .welcome(let payload) = welcome.payload else {
            throw SideDeckLinkError.failed("The Mac did not send welcome.")
        }
        return [
            "macName": payload.macName,
            "volume": payload.capabilities.volume,
            "brightness": payload.capabilities.brightness
        ]
    }

    func mute() async throws -> [String: Any] {
        guard connection != nil else { throw SideDeckLinkError.notConnected }
        let requestId = UUID().uuidString
        try await send(
            Message(
                id: requestId,
                type: .press,
                payload: .press(PressPayload(buttonId: "mute"))
            )
        )
        let result = try await receive(until: .result)
        guard case .result(let payload) = result.payload, payload.success else {
            throw SideDeckLinkError.remote("Mute failed.")
        }
        let state = try await receive(until: .state)
        guard case .state(let payload) = state.payload else {
            throw SideDeckLinkError.failed("The Mac did not send state.")
        }
        return [
            "volume": payload.volume,
            "mute": payload.mute,
            "brightness": payload.brightness
        ]
    }

    func disconnect() {
        queue.async {
            self.browser?.cancel()
            self.connection?.cancel()
            self.browser = nil
            self.connection = nil
            self.failWaiters(SideDeckLinkError.notConnected)
        }
    }

    private func findMac() async throws -> NWEndpoint {
        try await withCheckedThrowingContinuation { continuation in
            queue.async {
                let browser = NWBrowser(for: .bonjour(type: "_sidedeck._tcp", domain: nil), using: .tcp)
                self.browser = browser
                var finished = false
                let finish: (Result<NWEndpoint, Error>) -> Void = { result in
                    guard !finished else { return }
                    finished = true
                    browser.cancel()
                    self.browser = nil
                    continuation.resume(with: result)
                }
                browser.browseResultsChangedHandler = { results, _ in
                    if let endpoint = results.first?.endpoint {
                        finish(.success(endpoint))
                    }
                }
                browser.stateUpdateHandler = { state in
                    if case .failed(let error) = state {
                        finish(.failure(error))
                    }
                }
                browser.start(queue: self.queue)
                self.queue.asyncAfter(deadline: .now() + 8) {
                    finish(.failure(SideDeckLinkError.macNotFound))
                }
            }
        }
    }

    private func open(endpoint: NWEndpoint, pairing: PairingPayload) async throws {
        try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, Error>) in
            queue.async {
                self.connection?.cancel()
                self.buffer = FrameBuffer()
                let connection = NWConnection(to: endpoint, using: Self.parameters(for: pairing))
                self.connection = connection
                var finished = false
                connection.stateUpdateHandler = { state in
                    switch state {
                    case .ready:
                        guard !finished else { return }
                        finished = true
                        self.receiveLoop()
                        continuation.resume()
                    case .failed(let error):
                        guard !finished else { return }
                        finished = true
                        continuation.resume(throwing: error)
                    default:
                        break
                    }
                }
                connection.start(queue: self.queue)
            }
        }
    }

    private func send(_ message: Message) async throws {
        let frame = try FrameCodec.encode(message)
        try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, Error>) in
            queue.async {
                guard let connection = self.connection else {
                    continuation.resume(throwing: SideDeckLinkError.notConnected)
                    return
                }
                connection.send(content: frame, completion: .contentProcessed { error in
                    if let error {
                        continuation.resume(throwing: error)
                    } else {
                        continuation.resume()
                    }
                })
            }
        }
    }

    private func receive(until type: MessageType) async throws -> Message {
        try await withCheckedThrowingContinuation { continuation in
            queue.async {
                self.waiters.append((type, continuation))
            }
        }
    }

    private func receiveLoop() {
        connection?.receive(minimumIncompleteLength: 1, maximumLength: 64 * 1024) { [weak self] data, _, isComplete, error in
            guard let self else { return }
            if let data, !data.isEmpty {
                self.handle(data)
            }
            if error != nil || isComplete {
                self.failWaiters(error ?? SideDeckLinkError.failed("The Mac closed the connection."))
                return
            }
            self.receiveLoop()
        }
    }

    private func handle(_ data: Data) {
        do {
            let messages = try buffer.append(data)
            for message in messages {
                if case .error(let payload) = message.payload {
                    failWaiters(SideDeckLinkError.remote(payload.message))
                    return
                }
                if let index = waiters.firstIndex(where: { $0.0 == message.type }) {
                    let waiter = waiters.remove(at: index)
                    waiter.1.resume(returning: message)
                }
            }
        } catch {
            failWaiters(error)
        }
    }

    private func failWaiters(_ error: Error) {
        for waiter in waiters {
            waiter.1.resume(throwing: error)
        }
        waiters.removeAll()
    }

    private static func parameters(for pairing: PairingPayload) -> NWParameters {
        let tls = NWProtocolTLS.Options()
        let pskData = pairing.key.withUnsafeBytes { DispatchData(bytes: $0) }
        let identityData = Data(pairing.keyId.utf8).withUnsafeBytes { DispatchData(bytes: $0) }
        sec_protocol_options_add_pre_shared_key(
            tls.securityProtocolOptions,
            pskData as dispatch_data_t,
            identityData as dispatch_data_t
        )
        sec_protocol_options_append_tls_ciphersuite(
            tls.securityProtocolOptions,
            tls_ciphersuite_t(rawValue: UInt16(TLS_PSK_WITH_AES_128_GCM_SHA256))!
        )
        let parameters = NWParameters(tls: tls, tcp: NWProtocolTCP.Options())
        parameters.includePeerToPeer = true
        return parameters
    }
}
