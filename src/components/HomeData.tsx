import { absoluteUrl, CONTACT_EMAIL, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SOCIAL_LINKS, YOUTUBE_URL } from "@/lib/site";
import { JsonLd } from "./JsonLd";

export function HomeData() {
  const url = absoluteUrl("/");
  const publisher = { "@id": url + "#publisher" };
  const website = { "@id": url + "#website" };
  return <JsonLd data={{ "@graph": [
    {
      ...publisher, "@type": "Organization", name: SITE_NAME, alternateName: "위블", url,
      logo: absoluteUrl("/wibble-logo.png"), email: CONTACT_EMAIL,
      sameAs: [...SOCIAL_LINKS.flatMap(({ href }) => href ? [href] : []), YOUTUBE_URL],
    },
    {
      ...website, "@type": "WebSite", url, name: SITE_NAME, alternateName: "위블",
      inLanguage: "ko", description: SITE_DESCRIPTION, publisher,
    },
    {
      "@type": "WebPage", "@id": url + "#webpage", url, name: SITE_TITLE, description: SITE_DESCRIPTION,
      inLanguage: "ko", isPartOf: website, isAccessibleForFree: true,
    },
  ] }} />;
}
