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
    var onState: (([String: Any]) -> Void)?
    var onDeck: (([[String: Any]]) -> Void)?

    private let queue = DispatchQueue(label: "app.sidedeck.link")
    private var browser: NWBrowser?
    private var connection: NWConnection?
    private var buffer = FrameBuffer()
    private var inbox: [Message] = []
    private var waiters: [(id: UUID, type: MessageType, continuation: CheckedContinuation<Message, Error>)] = []
    private var pendingRequestIds: [UUID: String?] = [:]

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

        var buttons: [[String: Any]] = []
        if let deckMessage = try? await receive(until: .deck, timeout: 2),
           case .deck(let deck) = deckMessage.payload {
            buttons = buttonDictionaries(deck)
        }

        if let stateMessage = try? await receive(until: .state, timeout: 2),
           case .state(let state) = stateMessage.payload {
            onState?(stateDictionary(state))
        }

        return [
            "macName": payload.macName,
            "volume": payload.capabilities.volume,
            "brightness": payload.capabilities.brightness,
            "buttons": buttons
        ]
    }

    func press(buttonId: String) async throws -> [String: Any] {
        guard connection != nil else { throw SideDeckLinkError.notConnected }
        let requestId = UUID().uuidString
        try await send(
            Message(
                id: requestId,
                type: .press,
                payload: .press(PressPayload(buttonId: buttonId))
            )
        )
        let result = try await receive(until: .result, requestId: requestId, timeout: 8)
        guard case .result(let payload) = result.payload, payload.success else {
            if case .result(let failed) = result.payload {
                throw SideDeckLinkError.remote(failed.errorCode ?? "The Mac could not run that button.")
            }
            throw SideDeckLinkError.failed("The Mac did not confirm that button.")
        }
        let state = try await receive(until: .state, requestId: requestId, timeout: 4)
        guard case .state(let payload) = state.payload else {
            throw SideDeckLinkError.failed("The Mac did not send state.")
        }
        return stateDictionary(payload)
    }

    func setValue(control: String, value: Double) async throws -> [String: Any] {
        guard connection != nil else { throw SideDeckLinkError.notConnected }
        guard let kind = ControlKind(rawValue: control) else {
            throw SideDeckLinkError.failed("Unknown control \(control).")
        }
        let requestId = UUID().uuidString
        try await send(
            Message(
                id: requestId,
                type: .setValue,
                payload: .setValue(SetValuePayload(control: kind, value: min(1, max(0, value))))
            )
        )
        let result = try await receive(until: .result, requestId: requestId, timeout: 4)
        guard case .result(let payload) = result.payload, payload.success else {
            if case .result(let failed) = result.payload {
                throw SideDeckLinkError.remote(failed.errorCode ?? "The Mac could not change that control.")
            }
            throw SideDeckLinkError.failed("The Mac did not confirm that control.")
        }
        let state = try await receive(until: .state, requestId: requestId, timeout: 4)
        guard case .state(let statePayload) = state.payload else {
            throw SideDeckLinkError.failed("The Mac did not send state.")
        }
        return stateDictionary(statePayload)
    }

    func disconnect() {
        queue.async {
            self.browser?.cancel()
            self.connection?.cancel()
            self.browser = nil
            self.connection = nil
            self.inbox.removeAll()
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
                    switch state {
                    case .failed(let error):
                        finish(.failure(error))
                    case .cancelled:
                        finish(.failure(SideDeckLinkError.macNotFound))
                    default:
                        break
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
                self.inbox.removeAll()
                let connection = NWConnection(to: endpoint, using: Self.parameters(for: pairing))
                self.connection = connection
                var finished = false
                let finish: (Result<Void, Error>) -> Void = { result in
                    guard !finished else { return }
                    finished = true
                    continuation.resume(with: result)
                }
                connection.stateUpdateHandler = { state in
                    switch state {
                    case .ready:
                        self.receiveLoop()
                        finish(.success(()))
                    case .failed(let error):
                        finish(.failure(error))
                    case .cancelled:
                        finish(.failure(SideDeckLinkError.notConnected))
                    default:
                        break
                    }
                }
                connection.start(queue: self.queue)
                self.queue.asyncAfter(deadline: .now() + 8) {
                    guard !finished else { return }
                    connection.cancel()
                    finish(.failure(SideDeckLinkError.timeout))
                }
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

    private func receive(until type: MessageType, requestId: String? = nil, timeout: TimeInterval = 8) async throws -> Message {
        try await withCheckedThrowingContinuation { continuation in
            queue.async {
                if let index = self.inbox.firstIndex(where: { self.matches($0, type: type, requestId: requestId) }) {
                    let message = self.inbox.remove(at: index)
                    continuation.resume(returning: message)
                    return
                }
                let waiterId = UUID()
                self.waiters.append((waiterId, type, continuation))
                self.pendingRequestIds[waiterId] = requestId
                self.queue.asyncAfter(deadline: .now() + timeout) {
                    if let index = self.waiters.firstIndex(where: { $0.id == waiterId }) {
                        let waiter = self.waiters.remove(at: index)
                        self.pendingRequestIds[waiterId] = nil
                        waiter.continuation.resume(throwing: SideDeckLinkError.timeout)
                    }
                }
            }
        }
    }

    private func matches(_ message: Message, type: MessageType, requestId: String?) -> Bool {
        guard message.type == type else { return false }
        guard let requestId else { return true }
        if message.id == requestId { return true }
        if case .result(let payload) = message.payload {
            return payload.requestId == requestId
        }
        return false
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
                if case .state(let payload) = message.payload {
                    onState?(stateDictionary(payload))
                }
                if case .deck(let payload) = message.payload {
                    onDeck?(buttonDictionaries(payload))
                }
                if let index = waiters.firstIndex(where: { waiter in
                    matches(message, type: waiter.type, requestId: pendingRequestIds[waiter.id] ?? nil)
                }) {
                    let waiter = waiters.remove(at: index)
                    pendingRequestIds[waiter.id] = nil
                    waiter.continuation.resume(returning: message)
                } else {
                    inbox.append(message)
                }
            }
        } catch {
            failWaiters(error)
        }
    }

    private func failWaiters(_ error: Error) {
        for waiter in waiters {
            waiter.continuation.resume(throwing: error)
        }
        waiters.removeAll()
        pendingRequestIds.removeAll()
    }

    private func buttonDictionaries(_ deck: ClientDeck) -> [[String: Any]] {
        deck.pages.first?.buttons.map { button in
            var dictionary: [String: Any] = [
                "id": button.id,
                "slot": button.slot,
                "label": button.label,
                "color": button.color,
                "opacity": button.opacity ?? 1,
                "icon": [
                    "kind": button.icon.kind,
                    "ref": button.icon.ref
                ]
            ]
            if let onAppearance = button.onAppearance {
                var appearance: [String: Any] = [
                    "icon": [
                        "kind": onAppearance.icon.kind,
                        "ref": onAppearance.icon.ref
                    ],
                    "color": onAppearance.color,
                    "opacity": onAppearance.opacity
                ]
                if let label = onAppearance.label {
                    appearance["label"] = label
                }
                dictionary["onAppearance"] = appearance
            }
            if let activeWhen = button.activeWhen {
                dictionary["activeWhen"] = activeWhen
            }
            return dictionary
        } ?? []
    }

    private func stateDictionary(_ payload: StatePayload) -> [String: Any] {
        [
            "volume": payload.volume,
            "mute": payload.mute,
            "brightness": payload.brightness,
            "runningButtons": payload.runningButtons,
            "activeButtons": payload.activeButtons ?? []
        ]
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
