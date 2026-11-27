import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseAnswer, parseIndex } from "../src/lib/contract";
import { AccessState, getAccessState } from "../src/lib/access";

const CHAT_ID = "3f2b8c1e-1234-4abc-9def-0123456789ab";

const validIndex = {
  schemaVersion: 1,
  updatedAt: "2026-11-27T10:00:00.000Z",
  app: { version: "0.3.0", platform: "darwin", pid: 123 },
  capabilities: ["create", "inbox", "future-thing"],
  createFeatures: ["slides", "image"],
  status: { signedIn: true, launcherAccess: true, allowSend: false },
  options: { modes: [{ id: "flash", title: "Flash" }], image: { aspectRatios: [{ id: "1:1", title: "Square" }] } },
  chats: [
    { id: CHAT_ID, title: "Pricing", feature: "agent", projectId: null, updatedAt: "2026-11-27T09:00:00.000Z" },
    { id: "not-a-uuid", title: "Broken", feature: "agent", projectId: null, updatedAt: "2026-11-27T09:00:00.000Z" },
  ],
  artifacts: [],
  projects: [],
  runs: [],
  skills: [],
  prompts: [],
};

describe("parseIndex", () => {
  it("keeps valid items and drops broken ones", () => {
    const index = parseIndex(validIndex);
    assert.ok(index);
    assert.equal(index.chats.length, 1);
    assert.deepEqual(index.capabilities, ["create", "inbox", "future-thing"]);
    assert.equal(index.options.image?.aspectRatios?.[0]?.id, "1:1");
  });

  it("tolerates missing personal lists and options", () => {
    const index = parseIndex({ schemaVersion: 1, capabilities: [], createFeatures: [] });
    assert.ok(index);
    assert.deepEqual(index.chats, []);
    assert.equal(index.status.launcherAccess, false);
  });

  it("rejects other schema versions", () => {
    assert.equal(parseIndex({ ...validIndex, schemaVersion: 2 }), null);
    assert.equal(parseIndex(null), null);
  });
});

describe("parseAnswer", () => {
  it("parses a streaming answer", () => {
    const answer = parseAnswer({
      schemaVersion: 1,
      id: CHAT_ID,
      chatId: null,
      status: "streaming",
      mode: "flash",
      text: "Hel",
      errorCode: null,
      updatedAt: "2026-11-27T10:00:00.000Z",
    });
    assert.equal(answer?.status, "streaming");
  });
});

describe("getAccessState", () => {
  it("explains each missing step", () => {
    const index = parseIndex(validIndex);
    assert.equal(getAccessState({ installed: false, index }), AccessState.NOT_INSTALLED);
    assert.equal(getAccessState({ installed: true, index: null }), AccessState.NO_INDEX);
    assert.equal(getAccessState({ installed: true, index }), AccessState.READY);
    const off = parseIndex({ ...validIndex, status: { signedIn: true, launcherAccess: false, allowSend: false } });
    assert.equal(getAccessState({ installed: true, index: off }), AccessState.ACCESS_OFF);
  });
});
