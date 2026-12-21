import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// Server only. Keep v1 parameters fixed so stored hashes remain verifiable.
const prefix = "scrypt-v1";
const options = { N: 65536, r: 8, p: 2, maxmem: 96 * 1024 * 1024 };

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 32, options, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

// Registration policy (length, common passwords) belongs in the server handler.
export async function hashPassword(password: string): Promise<string> {
  if (!password) throw new Error("A password is required.");
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return [prefix, salt.toString("hex"), key.toString("hex")].join("$");
}

export async function verifyPassword(
  password: string,
  stored: string | null | undefined,
): Promise<boolean> {
  if (!stored || !password || stored.length !== prefix.length + 98) return false;
  const [version, salt, key] = stored.split("$");
  if (version !== prefix || !/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{64}$/.test(key)) {
    return false;
  }
  const actual = await derive(password, Buffer.from(salt, "hex"));
  return timingSafeEqual(actual, Buffer.from(key, "hex"));
}
