import { Keyboard } from "@raycast/api";

type Key = Keyboard.KeyEquivalent;

/** ⌘ on macOS, Ctrl on Windows, plus optional shift/option(alt). */
const primary = (key: Key, extra: ("shift" | "opt")[] = []): Keyboard.Shortcut => ({
  macOS: { modifiers: ["cmd", ...extra], key },
  Windows: { modifiers: ["ctrl", ...extra.map((modifier) => (modifier === "opt" ? "alt" : modifier))], key },
});

export const SHORTCUTS = {
  alternateSend: primary("enter", ["shift"]),
  continueInChatly: primary("j"),
  paste: primary("enter", ["opt"]),
  openInNewWindow: primary("n", ["shift"]),
  copyLink: primary("l", ["shift"]),
  createQuicklink: primary("q", ["shift"]),
  createSnippet: primary("s", ["shift"]),
  startChat: primary("t"),
  openPage: primary("o", ["shift"]),
  checkStatus: primary("i", ["shift"]),
  editPreferences: primary(","),
  quickAsk: primary("k", ["shift"]),
  refresh: Keyboard.Shortcut.Common.Refresh,
  copy: Keyboard.Shortcut.Common.Copy,
  new: Keyboard.Shortcut.Common.New,
  edit: Keyboard.Shortcut.Common.Edit,
  remove: Keyboard.Shortcut.Common.Remove,
  duplicate: Keyboard.Shortcut.Common.Duplicate,
};
