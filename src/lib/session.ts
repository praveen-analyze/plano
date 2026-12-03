// Stateless, signed session tokens — no Supabase Auth anymore.
//
// The token is "<payload-base64url>.<signature-base64url>", where payload is
// JSON `{ uid, exp }` and the signature is an HMAC-SHA256 over the payload
// bytes, keyed by SESSION_SECRET. Verified with the Web Crypto API so this
// file has no Node-only dependencies and can run in Next's middleware
// (Edge runtime) as well as in Server Components/Actions.

export const SESSION_COOKIE_NAME = "session";

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error(
      "Missing SESSION_SECRET in environment variables. Add a long random string to .env.local."
    );
  }
  return secret;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padLength = (4 - (str.length % 4)) % 4;
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(padLength);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function getHmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function createSessionToken(
  userId: string,
  maxAgeMs = 1000 * 60 * 60 * 24 * 30 // 30 days
): Promise<string> {
  const payloadBytes = new TextEncoder().encode(
    JSON.stringify({ uid: userId, exp: Date.now() + maxAgeMs })
  );
  const key = await getHmacKey();
  const signature = await crypto.subtle.sign("HMAC", key, payloadBytes);
  return `${toBase64Url(payloadBytes)}.${toBase64Url(new Uint8Array(signature))}`;
}

// Returns the user id if the token is present, correctly signed, and not
// expired — otherwise null. Never throws.
export async function verifySessionToken(
  token: string | undefined | null
): Promise<string | null> {
  if (!token) return null;

  const [payloadB64, sigB64] = token.split(".");
  if (!payloadB64 || !sigB64) return null;

  try {
    const payloadBytes = fromBase64Url(payloadB64);
    const signatureBytes = fromBase64Url(sigB64);

    const key = await getHmacKey();
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes as BufferSource,
      payloadBytes as BufferSource
    );
    if (!valid) return null;

    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      uid: string;
      exp: number;
    };
    if (typeof payload.uid !== "string" || typeof payload.exp !== "number") return null;
    if (payload.exp < Date.now()) return null;

    return payload.uid;
  } catch {
    return null;
  }
}
