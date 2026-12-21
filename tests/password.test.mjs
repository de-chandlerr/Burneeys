import assert from "node:assert/strict";
import test from "node:test";
import { hashPassword, verifyPassword } from "../src/lib/auth/password.ts";

const sample = "  midnight river café 47!  ";

test("correct password including spaces and Unicode verifies", async () => {
  const stored = await hashPassword(sample);
  assert.equal(await verifyPassword(sample, stored), true);
});

test("incorrect password fails", async () => {
  const stored = await hashPassword(sample);
  assert.equal(await verifyPassword(sample.trim(), stored), false);
});

test("each hash gets a fresh salt", async () => {
  const first = await hashPassword(sample);
  const second = await hashPassword(sample);
  assert.notEqual(first.split("$")[1], second.split("$")[1]);
});

test("missing, malformed and unsupported hashes fail", async () => {
  for (const bad of [null, undefined, "", "x".repeat(107), "scrypt-v2$" + "0".repeat(32) + "$" + "0".repeat(64)]) {
    assert.equal(await verifyPassword(sample, bad), false);
  }
});

test("empty password is rejected", async () => {
  await assert.rejects(hashPassword(""));
});
