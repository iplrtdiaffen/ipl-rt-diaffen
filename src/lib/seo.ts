import { RT_INFO } from "./rt-info";

export function pageHead(title: string, description: string) {
  const fullTitle = `${title} · ${RT_INFO.appName}`;
  return {
    meta: [
      { title: fullTitle },
      { name: "description", content: description },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
