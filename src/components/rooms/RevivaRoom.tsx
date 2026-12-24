import { RoomShell } from "./RoomShell";
import { Meetup } from "./reviva/Meetup";
import { Passport } from "./reviva/Passport";
import { Path } from "./reviva/Path";
import { Proof } from "./reviva/Proof";
import { Quests } from "./reviva/Quests";

export function RevivaRoom() {
  return <RoomShell app="reviva" play={[<Quests key="quests" />, <Proof key="proof" />, <Passport key="stamps" />, <Meetup key="meetups" />, <Path key="paths" />]} />;
}
