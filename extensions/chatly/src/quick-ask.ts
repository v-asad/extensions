import { LaunchProps } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { sendToChatly } from "./api/dispatch";
import { RequestAction } from "./lib/plan";

type Props = LaunchProps<{ arguments: { prompt?: string } }>;

export default async function Command(props: Props) {
  const prompt = (props.arguments?.prompt || props.fallbackText || "").trim();
  try {
    await sendToChatly({ action: RequestAction.QUICK_ASK, prompt, submit: false });
  } catch (error) {
    await showFailureToast(error, { title: "Couldn't open Quick Ask" });
  }
}
