import Image from "next/image";
import { Night } from "@/components/Night";
import { Out } from "@/components/Out";
import { KinplayRoom } from "@/components/rooms/KinplayRoom";
import { LabRoom } from "@/components/rooms/LabRoom";
import { RevivaaRoom } from "@/components/rooms/RevivaaRoom";
import { SavvoRoom } from "@/components/rooms/SavvoRoom";
import { studio } from "@/content/studio";
import { stopFor } from "@/lib/night";
import { structuredData } from "@/lib/structured-data";

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
      <header className="top">
        <span className="brand">
          <Image src="/mark.svg" alt="" width={36} height={36} priority unoptimized />
          AfterHours Labs
        </span>
        <nav aria-label="Studio">
          <a href="#brand" data-goto={stopFor("brand")} data-seconds="2.4">
            Brand
          </a>
          <Out href={studio.github}>GitHub</Out>
        </nav>
      </header>
      <Night
        dusk={
          <>
            <h1>The day job ends at six.</h1>
            <p>AfterHours Labs is an indie studio. We make useful apps in the hours after. Scroll to stay late.</p>
          </>
        }
        rooms={{ savvo: <SavvoRoom />, revivaa: <RevivaaRoom />, kinplay: <KinplayRoom />, lab: <LabRoom /> }}
        dawn={
          <>
            <h2>Good morning.</h2>
            <p>Back to the day job. Lights on again at six.</p>
            <p className="links">
              <Out className="go" href={studio.github}>
                Follow us on GitHub
              </Out>
              <button data-goto="0" data-seconds="4">
                Relive the night
              </button>
            </p>
          </>
        }
      />
    </>
  );
}
