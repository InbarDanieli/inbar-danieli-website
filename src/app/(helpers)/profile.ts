import { projects } from "./projects";
import { technologyStack } from "./technologyStack";

// Single source of truth for machine-readable representations of the homepage
// (llms.txt, markdown twin, JSON-LD, WebMCP tools). Keep in sync with hero.tsx.

export const SITE_URL = "https://inbardanieli.com";

export const profile = {
  name: "Inbar Danieli",
  jobTitle: "Software Developer",
  bio: "Software developer and open source contributor. A self-learner, always eager to explore new technologies, and continuously improve my skills. CSS enthusiast and responsible for developing the Reversim 2025 website.",
  image: `${SITE_URL}/inbar-danieli.png`,
  email: "inbar0308@gmail.com",
  links: [
    { label: "LinkedIn", url: "https://www.linkedin.com/in/inbar-danieli/" },
    { label: "GitHub", url: "https://github.com/inbardanieli" },
    { label: "Medium", url: "https://medium.com/@inbardanieli" },
    { label: "CodePen", url: "https://codepen.io/InbarDanieli" },
  ],
  projects,
  technologyStack,
};

export function profileMarkdown(): string {
  return `# ${profile.name}

> ${profile.jobTitle}. ${profile.bio}

## Projects

${profile.projects
  .map((p) => `- [${p.title}](${p.url}): ${p.description}`)
  .join("\n")}

## Technology Stack

${profile.technologyStack.map((t) => `- ${t}`).join("\n")}

## Contact

- Email: [${profile.email}](mailto:${profile.email})
${profile.links.map((l) => `- ${l.label}: [${l.url}](${l.url})`).join("\n")}

## Optional

- [Homepage (HTML)](${SITE_URL}/)
- [Sitemap](${SITE_URL}/sitemap.xml)
`;
}

export function llmsTxt(): string {
  return `# ${profile.name}

> Personal website of ${profile.name}, a ${profile.jobTitle.toLowerCase()}. ${profile.bio}

This site is a single-page portfolio. A full markdown version of the homepage is available at ${SITE_URL}/index.md (or request ${SITE_URL}/ with \`Accept: text/markdown\`).

## Docs

- [Homepage in markdown](${SITE_URL}/index.md): Bio, projects, technology stack and contact links

## Projects

${profile.projects
  .map((p) => `- [${p.title}](${p.url}): ${p.description}`)
  .join("\n")}

## Contact

${profile.links.map((l) => `- [${l.label}](${l.url})`).join("\n")}
- [Email](mailto:${profile.email})

## Optional

- [Sitemap](${SITE_URL}/sitemap.xml)
`;
}

export function notFoundMarkdown(path: string): string {
  return `# 404 - Page not found

The page \`${path}\` does not exist on ${SITE_URL}.

- [Homepage in markdown](${SITE_URL}/index.md)
- [llms.txt](${SITE_URL}/llms.txt)
- [Sitemap](${SITE_URL}/sitemap.xml)
`;
}

export function personJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: profile.name,
        jobTitle: profile.jobTitle,
        description: profile.bio,
        url: SITE_URL,
        image: profile.image,
        email: `mailto:${profile.email}`,
        sameAs: profile.links.map((l) => l.url),
        knowsAbout: profile.technologyStack,
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: profile.name,
        inLanguage: "en",
        author: { "@id": `${SITE_URL}/#person` },
      },
      {
        "@type": "ProfilePage",
        "@id": `${SITE_URL}/#profilepage`,
        url: SITE_URL,
        name: profile.name,
        mainEntity: { "@id": `${SITE_URL}/#person` },
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
    ],
  };
}
