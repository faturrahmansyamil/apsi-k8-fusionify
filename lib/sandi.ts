// Hash password dengan PBKDF2 (Web Crypto, tersedia di browser dan Node).
// Catatan: di draft ini data tetap di localStorage browser, jadi ini bukan keamanan server sungguhan.

const ULANG = 100_000;

const hex = (buf: ArrayBuffer | Uint8Array) =>
  Array.from(buf instanceof Uint8Array ? buf : new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

export function buatGaram(): string {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return hex(a);
}

export async function hashPassword(password: string, garam: string): Promise<string> {
  const kunci = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bit = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(garam), iterations: ULANG },
    kunci,
    256,
  );
  return hex(bit);
}

export async function cocokPassword(password: string, garam: string, hash: string): Promise<boolean> {
  return (await hashPassword(password, garam)) === hash;
}
