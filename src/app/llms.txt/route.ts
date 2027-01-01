import { apps, brandKit, lab, studio } from "@/content/studio";

/** A plain-text version of the site for AI assistants. */
export function GET() {
  const about = Object.values(apps).map((a) =>
    [`## ${a.name}`, "", `${a.platform}.`, "", ...a.chapters.map((c) => `- ${c.tab}: ${c.text}`), "", `- [Website](${a.site})`, ...(a.code ? [`- [Code](${a.code})`] : [])].join("\n"),
  );
  const build = ["## Build with us", "", ...lab.filter((c) => c.id === "build").map((c) => `${c.title} ${c.text}`), "", `- [Email](mailto:${studio.email}): ${studio.email}`].join("\n");
  const links = ["## Studio", "", `- [Website](${studio.url})`, `- [GitHub](${studio.github})`, `- [Brand kit](${studio.url}${brandKit}): logos, colours, posters and banners`].join("\n");
  return new Response([`# ${studio.name}`, `> ${studio.description}`, ...about, build, links].join("\n\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
