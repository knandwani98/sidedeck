export type PairingPayload = {
  v: number;
  macId: string;
  keyId: string;
  key: string;
  port: number;
};

export function parsePairingPayload(raw: string): PairingPayload {
  const payload = JSON.parse(raw) as PairingPayload;
  if (
    payload.v !== 1 ||
    !payload.macId ||
    !payload.keyId ||
    !payload.key ||
    typeof payload.port !== 'number'
  ) {
    throw new Error('That QR code is not a SideDeck pairing code.');
  }
  return payload;
}
