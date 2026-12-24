import { RoomShell } from "./RoomShell";
import { Learning } from "./savvo/Learning";
import { Messages } from "./savvo/Messages";
import { Month } from "./savvo/Month";

export function SavvoRoom() {
  return <RoomShell app="savvo" play={[<Messages key="messages" />, <Learning key="learning" />, <Month key="month" />]} />;
}
