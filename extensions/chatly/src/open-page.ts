import { LaunchProps, showHUD } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { openInChatly } from "./api/dispatch";
import { buildOpenLink } from "./lib/links";
import { OPEN_PATHS } from "./lib/pages";

type Props = LaunchProps<{ arguments: { page: string } }>;

export default async function Command(props: Props) {
  const page = props.arguments?.page ?? "/";
  if (!OPEN_PATHS.has(page)) {
    await showHUD("That page can't be opened from Raycast");
    return;
  }
  try {
    await openInChatly({ link: buildOpenLink(page), webPath: page });
  } catch (error) {
    await showFailureToast(error, { title: "Couldn't open Chatly" });
  }
}
