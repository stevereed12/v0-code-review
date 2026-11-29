import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { canonicalDigest, verifyPublishedEdition } from "../lib/morning-readback"
const fixture = JSON.parse(readFileSync("tests/fixtures/morning-edition.json","utf8"))
const secret = "s".repeat(32)
const request = (key: string, id = fixture.editionId) => new Request("https://example.com/api/internal/morning-edition?editionId=" + id, { headers: { authorization: "Bearer " + key } })
test("readback authenticates and returns a content digest, never the edition", async () => {
  let reads = 0
  const deps = { secret, read: async () => { reads++; return fixture } }
  assert.equal((await verifyPublishedEdition(request("bad"), deps)).status, 401)
  assert.equal(reads, 0)
  const r = await verifyPublishedEdition(request(secret), deps)
  assert.equal(r.status, 200)
  assert.equal(r.headers.get("cache-control"), "no-store")
  assert.deepEqual(await r.json(), { editionId: fixture.editionId, status: "verified", canonicalSha256: canonicalDigest(fixture) })
  assert.equal((await verifyPublishedEdition(request(secret), { secret, read: async () => null })).status, 404)
  assert.equal((await verifyPublishedEdition(request(secret), { secret, read: async () => ({ ...fixture, editionId: "wrong" }) })).status, 409)
})
test("canonical hash is stable across object ordering but not changed data", () => {
  assert.equal(canonicalDigest({ b: 2, a: [{ c: 1 }] }), canonicalDigest({ a: [{ c: 1 }], b: 2 }))
  assert.notEqual(canonicalDigest(fixture), canonicalDigest({ ...fixture, unavailable: ["changed"] }))
})
