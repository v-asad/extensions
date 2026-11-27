import { CreateCommand, CreateLaunchProps } from "./components/create-command";
import { Feature } from "./lib/contract";

export default function Command(props: CreateLaunchProps) {
  return <CreateCommand feature={Feature.WHITEBOARD} launchProps={props} />;
}
