import { useCachedPromise } from "@raycast/utils";
import { loadChatlyState } from "../api/chatly";
import { getAccessState } from "../lib/access";

/** The installed app and its index, cached between runs so lists render instantly. */
export const useChatly = () => {
  const { data, isLoading, revalidate } = useCachedPromise(loadChatlyState, [], { keepPreviousData: true });
  const state = data ?? null;
  const accessState = state ? getAccessState({ installed: state.app !== null, index: state.index }) : null;
  return { state, accessState, isLoading, revalidate };
};
