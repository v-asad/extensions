import { IntegrationIndex } from "./contract";

export enum AccessState {
  NOT_INSTALLED = "not-installed",
  /** Installed, but no readable index: an app version without launcher support, or never opened. */
  NO_INDEX = "no-index",
  SIGNED_OUT = "signed-out",
  ACCESS_OFF = "access-off",
  READY = "ready",
}

/** Whether personal lists (chats, artifacts, runs…) can be shown, and if not, why. */
export const getAccessState = ({ installed, index }: { installed: boolean; index: IntegrationIndex | null }) => {
  if (!installed) return AccessState.NOT_INSTALLED;
  if (!index) return AccessState.NO_INDEX;
  if (!index.status.signedIn) return AccessState.SIGNED_OUT;
  if (!index.status.launcherAccess) return AccessState.ACCESS_OFF;
  return AccessState.READY;
};
