import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
// AES-256-GCM for PAN. Key comes from the environment, never from the database.
function key() {
    const raw = process.env.PAN_ENCRYPTION_KEY;
    const k = raw ? Buffer.from(raw, "base64") : null;
    if (!k || k.length !== 32)
        throw new Error("PAN_ENCRYPTION_KEY must be 32 bytes, base64 encoded (openssl rand -base64 32)");
    return k;
}
export function encryptText(plain) {
    const iv = randomBytes(12);
    const c = createCipheriv("aes-256-gcm", key(), iv);
    const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
    return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), data.toString("base64")].join(":");
}
export function decryptText(stored) {
    try {
        const [v, iv, tag, data] = stored.split(":");
        if (v !== "v1")
            return null;
        const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
        d.setAuthTag(Buffer.from(tag, "base64"));
        return Buffer.concat([d.update(Buffer.from(data, "base64")), d.final()]).toString("utf8");
    }
    catch {
        return null;
    }
}
