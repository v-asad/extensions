import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AnswerErrorCode, Feature, parseIndex } from "../src/lib/contract";
import { getFeatureOptionFields, getModeChoices, OptionKey } from "../src/lib/features";
import { buildInlineAnswerMarkdown } from "../src/lib/inline-answer";
import { describeRunTiming } from "../src/lib/runs";
import { RunStatus } from "../src/lib/contract";

const PROJECT_ID = "682e36cf-7d19-4328-b095-2b2cd04432c0";

const indexWith = (options: unknown) => parseIndex({ schemaVersion: 1, capabilities: [], createFeatures: [], options });

const APP_OPTIONS = {
  modes: [
    { id: "flash", title: "Flash", description: "" },
    { id: "pro", title: "Pro", description: "" },
  ],
  image: {
    models: [{ id: "41304", title: "Auto" }],
    aspectRatios: [{ id: "16:9", title: "Landscape" }],
  },
  video: { models: [], aspectRatios: [{ id: "9:16", title: "Portrait" }], durations: [5, 10] },
  music: { styles: [{ id: "upbeat-pop", title: "Upbeat Pop" }], durations: [30, 60] },
  docs: { docTypes: [{ id: "markdown", title: "Plain" }] },
  slides: { maxCount: 12 },
  research: { depths: [{ id: "ultradeep", title: "Ultra Depth" }] },
  explainerVideo: { aspectRatios: [{ id: "16:9", title: "Landscape" }] },
};

const keysOf = (feature: Feature, index: ReturnType<typeof parseIndex>) =>
  getFeatureOptionFields(feature, index).map((field) => field.key);

describe("option fields from the app's index", () => {
  const index = indexWith(APP_OPTIONS);

  it("shows only the lists the app shares", () => {
    assert.deepEqual(keysOf(Feature.SLIDES, index), [OptionKey.COUNT]);
    assert.deepEqual(keysOf(Feature.GRAPHS, index), []);
    assert.deepEqual(keysOf(Feature.ADS, index), []);
    assert.deepEqual(keysOf(Feature.VIDEO, index), [OptionKey.DURATION, OptionKey.ASPECT_RATIO]);
    assert.deepEqual(keysOf(Feature.IMAGE, index), [OptionKey.ASPECT_RATIO, OptionKey.MODEL]);
  });

  it("uses the app's ids", () => {
    const image = getFeatureOptionFields(Feature.IMAGE, index);
    assert.deepEqual(image.find((field) => field.key === OptionKey.MODEL)?.choices, [
      { value: "41304", title: "Auto" },
    ]);
    const depth = getFeatureOptionFields(Feature.RESEARCH, index)[0];
    assert.deepEqual(depth?.choices, [{ value: "ultradeep", title: "Ultra Depth" }]);
  });

  it("offers slide counts up to the app's maximum", () => {
    const count = getFeatureOptionFields(Feature.SLIDES, indexWith({ ...APP_OPTIONS, slides: { maxCount: 9 } }))[0];
    assert.deepEqual(
      count?.choices.map((choice) => choice.value),
      ["3", "5", "8", "9"],
    );
    const full = getFeatureOptionFields(Feature.SLIDES, index)[0];
    assert.deepEqual(
      full?.choices.map((choice) => choice.value),
      ["3", "5", "8", "10", "12"],
    );
  });

  it("explains that the music length depends on the model", () => {
    const duration = getFeatureOptionFields(Feature.MUSIC, index).find((field) => field.key === OptionKey.DURATION);
    assert.ok(duration?.info?.includes("Auto"));
  });

  it("uses the app's modes", () => {
    assert.deepEqual(
      getModeChoices(index).map((choice) => choice.value),
      ["flash", "pro"],
    );
  });
});

describe("option fields before the app shares its lists", () => {
  const firstLaunch = indexWith({ modes: APP_OPTIONS.modes });

  it("falls back to built-in lists with values the app accepts", () => {
    const docs = getFeatureOptionFields(Feature.DOCS, firstLaunch)[0];
    assert.deepEqual(
      docs?.choices.map((choice) => choice.value),
      ["markdown", "canvas"],
    );
    const depth = getFeatureOptionFields(Feature.RESEARCH, null)[0];
    assert.deepEqual(
      depth?.choices.map((choice) => choice.value),
      ["standard", "deep", "ultradeep"],
    );
    assert.deepEqual(keysOf(Feature.SLIDES, firstLaunch), [OptionKey.COUNT]);
  });

  it("offers no pickers for options the app doesn't take", () => {
    assert.deepEqual(keysOf(Feature.GRAPHS, firstLaunch), []);
    assert.deepEqual(keysOf(Feature.ADS, null), []);
    assert.deepEqual(keysOf(Feature.MUSIC, null), [OptionKey.STYLE]);
    assert.deepEqual(keysOf(Feature.IMAGE, null), [OptionKey.ASPECT_RATIO]);
  });

  it("offers the modes Chatly has", () => {
    assert.deepEqual(
      getModeChoices(null).map((choice) => choice.value),
      ["flash", "pro", "ultra"],
    );
  });
});

describe("index items", () => {
  it("reads projects without a chat count", () => {
    const index = parseIndex({
      schemaVersion: 1,
      projects: [{ id: PROJECT_ID, title: "Launch", updatedAt: "2026-09-16T08:49:14.657Z" }],
    });
    assert.deepEqual(index?.projects, [{ id: PROJECT_ID, title: "Launch", updatedAt: "2026-09-16T08:49:14.657Z" }]);
  });
});

describe("describeRunTiming", () => {
  const now = new Date("2026-11-27T12:00:00.000Z");
  const base = { chatId: PROJECT_ID, title: "", feature: "agent" };

  it("shows the elapsed time when the app knows when the run started", () => {
    const run = {
      ...base,
      status: RunStatus.FINISHED,
      startedAt: "2026-11-27T11:50:00.000Z",
      finishedAt: "2026-11-27T11:55:00.000Z",
    };
    assert.deepEqual(describeRunTiming(run, now), { text: "5m", tooltip: "5m ago" });
  });

  it("shows when a run from the server finished instead of a zero duration", () => {
    const at = "2026-11-27T09:00:00.000Z";
    const run = { ...base, status: RunStatus.FINISHED, startedAt: at, finishedAt: at };
    assert.deepEqual(describeRunTiming(run, now), { text: "3h ago", tooltip: "3h ago" });
  });
});

describe("buildInlineAnswerMarkdown", () => {
  const answer = {
    schemaVersion: 1 as const,
    id: PROJECT_ID,
    chatId: null,
    status: "error" as never,
    mode: null,
    text: "",
    errorCode: AnswerErrorCode.LIMIT_REACHED,
    updatedAt: "2026-11-27T10:00:00.000Z",
  };

  it("explains a reached limit", () => {
    const markdown = buildInlineAnswerMarkdown({ question: "Hi", phase: "error", answer });
    assert.ok(markdown.startsWith("> Hi\n\n## Couldn't get an answer"));
    assert.ok(markdown.includes("reached your plan's limit"));
  });

  it("keeps the partial answer and adds the reason", () => {
    const markdown = buildInlineAnswerMarkdown({ question: "Hi", phase: "error", answer: { ...answer, text: "Part" } });
    assert.ok(markdown.includes("Part\n\n---\n\n_You've reached your plan's limit"));
  });
});
