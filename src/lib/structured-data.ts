import { apps, studio } from "@/content/studio";

const org = `${studio.url}/#studio`;

/** Tells search engines who the studio is and which apps are ours. */
export const structuredData = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": org,
      name: studio.name,
      url: studio.url,
      description: studio.description,
      logo: `${studio.url}/apple-icon.png`,
      email: studio.email,
      sameAs: [studio.github],
    },
    { "@type": "WebSite", "@id": `${studio.url}/#site`, name: studio.name, url: studio.url, publisher: { "@id": org } },
    {
      "@type": "ItemList",
      name: `Apps by ${studio.name}`,
      itemListElement: Object.values(apps).map((a, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: { "@type": a.platform.startsWith("Android") ? "MobileApplication" : "WebApplication", name: a.name, url: a.site, description: a.chapters[0].text, publisher: { "@id": org } },
      })),
    },
  ],
}).replace(/</g, "\\u003c");
