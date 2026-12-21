export function passwordHint(raw: string) {
  if (raw.length > 128) return "Use at most 128 characters.";
  const text = raw.trim().toLowerCase();
  const compact = text.replace(/[^a-z0-9]/g, "");
  const normalized = compact
    .replaceAll("0", "o")
    .replaceAll("4", "a")
    .replaceAll("1", "i")
    .replaceAll("3", "e")
    .replaceAll("5", "s");
  const sequence = [
    "01234567890123456789",
    "abcdefghijklmnopqrstuvwxyz",
    "qwertyuiopasdfghjklzxcvbnm",
  ].some(
    (row) =>
      compact.length >= 5 &&
      (row.includes(compact) ||
        row.split("").reverse().join("").includes(compact)),
  );
  if (
    sequence ||
    /^(?:password|passw0rd|admin|welcome|qwerty|letmein|burneeys|abc123|123456|iloveyou|monkey|dragon|login|test|secret)(?:password|qwerty)*[0-9]*$/.test(
      compact,
    ) ||
    /^(password|welcome|admin|letmein|burneeys)[a-z0-9]{0,5}$/.test(
      normalized,
    ) ||
    /^(.{1,16})\1+$/u.test(text) ||
    (text.length >= 6 && new Set(text).size <= 2) ||
    (compact.length >= 6 && /^(.{1,12})\1+$/.test(compact))
  )
    return "Common pattern. Try unrelated words.";
  if (text.length < 12) return "Use at least 12 characters.";
  return "";
}
