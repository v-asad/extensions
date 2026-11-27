import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Capability, Feature, InboxAction, Mode, PROMPT_MAX_LENGTH } from "../src/lib/contract";
import { buildFeaturePrompt, planRequest, PlanEnvironment, RequestAction } from "../src/lib/plan";

const ALL_CAPABILITIES = new Set<string>(Object.values(Capability));
const ALL_FEATURES = new Set<string>(Object.values(Feature));

const env = (overrides: Partial<PlanEnvironment> = {}): PlanEnvironment => ({
  installed: true,
  capabilities: ALL_CAPABILITIES,
  createFeatures: ALL_FEATURES,
  webFallback: true,
  allowSend: true,
  ...overrides,
});

const OLD_APP = env({ capabilities: new Set(), createFeatures: new Set(), allowSend: undefined });

describe("planRequest", () => {
  it("uses create links when the app supports the feature", () => {
    const plan = planRequest(
      {
        action: RequestAction.CREATE,
        feature: Feature.SLIDES,
        prompt: "Q3 update",
        submit: true,
        options: { count: 10, style: "clean" },
      },
      env(),
    );
    assert.equal(plan.kind, "link");
    assert.equal(
      plan.kind === "link" && plan.url,
      "chatly://create/slides?prompt=Q3%20update&submit=true&source=raycast&count=10&style=clean",
    );
  });

  it("falls back to a new chat with the options in words on an older app", () => {
    const plan = planRequest(
      {
        action: RequestAction.CREATE,
        feature: Feature.SLIDES,
        prompt: "Q3 update",
        submit: true,
        mode: Mode.PRO,
        options: { count: 10 },
        optionLabels: ["10 slides"],
      },
      OLD_APP,
    );
    assert.equal(plan.kind, "link");
    const url = plan.kind === "link" ? new URL(plan.url) : null;
    assert.equal(url?.host, "new");
    assert.equal(url?.searchParams.get("prompt"), "Create a slide presentation (10 slides): Q3 update");
    assert.equal(url?.searchParams.get("mode"), null, "mode needs the mode capability");
    assert.equal(url?.searchParams.get("submit"), "true");
  });

  it("falls back when the app has create links but not this feature", () => {
    const plan = planRequest(
      { action: RequestAction.CREATE, feature: Feature.TRIP, prompt: "Lisbon", submit: false },
      env({ createFeatures: new Set([Feature.SLIDES]) }),
    );
    assert.ok(plan.kind === "link" && plan.url.startsWith("chatly://new?prompt=Plan%20a%20trip%3A%20Lisbon"));
  });

  it("sends files and long prompts through the inbox", () => {
    const plan = planRequest(
      { action: RequestAction.CREATE, feature: Feature.DOCS, prompt: "Report", submit: true, files: ["/tmp/a.pdf"] },
      env(),
    );
    assert.equal(plan.kind, "inbox");
    assert.equal(plan.kind === "inbox" && plan.draft.action, InboxAction.CREATE);
    assert.deepEqual(plan.kind === "inbox" && plan.draft.files, ["/tmp/a.pdf"]);

    const long = planRequest(
      { action: RequestAction.NEW, prompt: "x".repeat(PROMPT_MAX_LENGTH + 1), submit: true },
      env(),
    );
    assert.equal(long.kind, "inbox");
  });

  it("truncates long prompts and copies the full text without an inbox", () => {
    const prompt = "word ".repeat(3000);
    const plan = planRequest({ action: RequestAction.NEW, prompt, submit: true }, OLD_APP);
    assert.equal(plan.kind, "link");
    if (plan.kind !== "link") return;
    assert.equal(plan.copyText, prompt.trim());
    const sent = new URL(plan.url).searchParams.get("prompt") ?? "";
    assert.ok(sent.length <= PROMPT_MAX_LENGTH);
  });

  it("opens files with the app when there is no inbox", () => {
    const plan = planRequest(
      { action: RequestAction.NEW, prompt: "What is this?", submit: true, files: ["/tmp/a.pdf"] },
      OLD_APP,
    );
    assert.equal(plan.kind, "files");
    assert.equal(plan.kind === "files" && plan.copyText, "What is this?");
  });

  it("opens the web dashboard when the app isn't installed", () => {
    const plan = planRequest(
      { action: RequestAction.CREATE, feature: Feature.IMAGE, prompt: "a cat", submit: true },
      env({ installed: false }),
    );
    assert.equal(plan.kind === "web" && plan.url, "https://chatlyai.app/agent/image?prompt=a%20cat");
    assert.equal(
      planRequest(
        { action: RequestAction.NEW, prompt: "hi", submit: true },
        env({ installed: false, webFallback: false }),
      ).kind,
      "not-installed",
    );
  });

  it("explains when sending is off", () => {
    const plan = planRequest({ action: RequestAction.NEW, prompt: "hi", submit: true }, env({ allowSend: false }));
    assert.ok(plan.kind === "link" && plan.message.includes("Let other apps send messages"));
  });

  it("passes skill, mode and project on agent create links", () => {
    const plan = planRequest(
      {
        action: RequestAction.CREATE,
        feature: Feature.AGENT,
        prompt: "notes",
        submit: true,
        mode: Mode.THINKING,
        projectId: "3f2b8c1e-1234-4abc-9def-0123456789ab",
        skill: { id: "meeting-notes", name: "Meeting Notes" },
      },
      env(),
    );
    const url = plan.kind === "link" ? new URL(plan.url) : null;
    assert.equal(url?.host, "create");
    assert.equal(url?.searchParams.get("skill"), "meeting-notes");
    assert.equal(url?.searchParams.get("mode"), "thinking");
    assert.equal(url?.searchParams.get("projectId"), "3f2b8c1e-1234-4abc-9def-0123456789ab");
  });

  it("uses quick-ask links for quick ask", () => {
    const plan = planRequest({ action: RequestAction.QUICK_ASK, prompt: "a+b", submit: false }, OLD_APP);
    assert.equal(plan.kind === "link" && plan.url, "chatly://quick-ask?prompt=a%2Bb");
  });
});

describe("buildFeaturePrompt", () => {
  it("mentions skills by name", () => {
    assert.equal(
      buildFeaturePrompt({ feature: Feature.AGENT, prompt: "draft", skill: { id: "x", name: "Writer" } }),
      "Use my “Writer” skill.\n\ndraft",
    );
  });
  it("keeps plain agent prompts as they are", () => {
    assert.equal(buildFeaturePrompt({ feature: Feature.AGENT, prompt: " hello " }), "hello");
  });
});
