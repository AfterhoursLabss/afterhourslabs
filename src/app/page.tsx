import Image from "next/image";
import { Night } from "@/components/Night";
import { KinplayRoom } from "@/components/rooms/KinplayRoom";
import { LabRoom } from "@/components/rooms/LabRoom";
import { RevivaRoom } from "@/components/rooms/RevivaRoom";
import { SavvoRoom } from "@/components/rooms/SavvoRoom";
import { studio } from "@/content/studio";

export default function Home() {
  return (
    <>
      <header className="top">
        <span className="brand">
          <Image src="/mark.png" alt="" width={36} height={36} priority />
          AfterHours Labs
        </span>
        <a href={studio.github}>GitHub</a>
      </header>
      <Night
        dusk={
          <>
            <h1>The day job ends at six.</h1>
            <p>AfterHours Labs is an indie studio. We make useful apps in the hours after. Scroll to stay late.</p>
          </>
        }
        rooms={{ savvo: <SavvoRoom />, reviva: <RevivaRoom />, kinplay: <KinplayRoom />, lab: <LabRoom /> }}
        dawn={
          <>
            <h2>Good morning.</h2>
            <p>Back to the day job. The lights come on again at six.</p>
            <p className="links">
              <a className="go" href={studio.github}>
                Follow us on GitHub
              </a>
              <button data-goto="0" data-seconds="4">
                Live the night again
              </button>
            </p>
          </>
        }
      />
    </>
  );
}
