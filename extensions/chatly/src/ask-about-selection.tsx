import { InstructionCommand, InstructionLaunchProps, InstructionSource } from "./components/instruction-command";

export default function Command(props: InstructionLaunchProps) {
  return <InstructionCommand source={InstructionSource.SELECTION} launchProps={props} />;
}
