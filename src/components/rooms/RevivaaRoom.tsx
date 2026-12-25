import { RoomShell } from "./RoomShell";
import { Meetup } from "./revivaa/Meetup";
import { Passport } from "./revivaa/Passport";
import { Path } from "./revivaa/Path";
import { Proof } from "./revivaa/Proof";
import { Quests } from "./revivaa/Quests";

export function RevivaaRoom() {
  return <RoomShell app="revivaa" play={[<Quests key="quests" />, <Proof key="proof" />, <Passport key="stamps" />, <Meetup key="meetups" />, <Path key="paths" />]} />;
}
