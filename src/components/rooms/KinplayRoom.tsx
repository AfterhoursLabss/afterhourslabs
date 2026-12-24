import { RoomShell } from "./RoomShell";
import { Board } from "./kinplay/Board";
import { Shelf } from "./kinplay/Shelf";

export function KinplayRoom() {
  return <RoomShell app="kinplay" play={[<Board key="play" />, <Shelf key="shelf" />]} />;
}
