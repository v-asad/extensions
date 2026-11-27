import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Feature } from "../src/lib/contract";
import { getFeatureOptionFields, normalizeOptions, OptionKey } from "../src/lib/features";
import { formatDuration, formatRelative } from "../src/lib/format";
import { buildInstructionPrompt, Instruction } from "../src/lib/instructions";
import { truncatePrompt } from "../src/lib/links";
import { buildPresetQuicklink, fillPlaceholders, getPlaceholders, Placeholder } from "../src/lib/presets";
import { groupRuns } from "../src/lib/runs";
import { RunStatus } from "../src/lib/contract";

describe("presets", () => {
  it("fills placeholders", () => {
    const prompt = "Summarize {selection} for {argument}";
    assert.deepEqual(getPlaceholders(prompt), [Placeholder.SELECTION, Placeholder.ARGUMENT]);
    assert.equal(
      fillPlaceholders(prompt, { [Placeholder.SELECTION]: "this", [Placeholder.ARGUMENT]: "Sam" }),
      "Summarize this for Sam",
    );
  });

  it("builds quicklinks with Raycast's own placeholders", () => {
    const link = buildPresetQuicklink(
      { id: "1", title: "Slides", prompt: "5 slides on {selection}", target: Feature.SLIDES },
      { canCreate: true, submit: true },
    );
    assert.equal(link, "chatly://create/slides?prompt=5%20slides%20on%20{selection}&submit=true&source=raycast");
    const fallback = buildPresetQuicklink(
      { id: "2", title: "Ask", prompt: "Explain {argument}", target: Feature.SLIDES },
      { canCreate: false, submit: false },
    );
    assert.ok(
      fallback.startsWith(
        'chatly://new?prompt=Create%20a%20slide%20presentation%3A%20Explain%20{argument name="Input"}',
      ),
    );
  });
});

describe("features", () => {
  it("falls back to built-in lists and normalizes options", () => {
    const fields = getFeatureOptionFields(Feature.IMAGE, null);
    assert.equal(fields[0]?.key, OptionKey.ASPECT_RATIO);
    const { options, labels } = normalizeOptions(Feature.SLIDES, { count: "10", style: "", model: "x" }, []);
    assert.deepEqual(options, { count: 10 });
    assert.deepEqual(labels, ["10 slides"]);
  });
});

describe("instructions", () => {
  it("fences the source text", () => {
    assert.equal(
      buildInstructionPrompt({ instruction: Instruction.TRANSLATE, details: "German", text: "Hi" }),
      'Translate the text below into German. Keep the formatting.\n\n"""\nHi\n"""',
    );
  });
});

describe("format", () => {
  const now = new Date("2026-11-27T12:00:00.000Z");
  it("formats relative times and durations", () => {
    assert.equal(formatRelative("2026-11-27T11:55:00.000Z", now), "5m ago");
    assert.equal(formatRelative("2026-11-26T10:00:00.000Z", now), "yesterday");
    assert.equal(formatDuration("2026-11-27T10:55:00.000Z", null, now), "1h 5m");
  });
  it("truncates at word boundaries", () => {
    assert.equal(truncatePrompt("hello world again", 12), "hello world…");
  });
});

describe("runs", () => {
  it("puts runs needing input first", () => {
    const base = { title: "", feature: "agent", finishedAt: null, startedAt: "2026-11-27T10:00:00.000Z" };
    const groups = groupRuns([
      { ...base, chatId: "a", status: RunStatus.RUNNING },
      { ...base, chatId: "b", status: RunStatus.NEEDS_INPUT },
      { ...base, chatId: "c", status: RunStatus.FAILED },
    ]);
    assert.deepEqual(
      [groups.needsInput, groups.running, groups.finished].map((group) => group.map((run) => run.chatId)),
      [["b"], ["a"], ["c"]],
    );
  });
});
