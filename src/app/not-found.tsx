import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Asleep } from "@/components/Asleep";
import { studio } from "@/content/studio";

export const metadata: Metadata = { title: `Page not found | ${studio.name}` };

export default function NotFound() {
  return (
    <>
      <header className="top">
        <Link className="brand" href="/">
          <Image src="/mark.svg" alt="" width={36} height={36} priority unoptimized />
          {studio.name}
        </Link>
      </header>
      <main className="asleep">
        <Asleep />
        <div className="beat" data-beat="0">
          <h1>Even we’re asleep.</h1>
          <p>There’s no page at this address.</p>
          <p className="links">
            <Link className="go" href="/">
              Go to the start
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
