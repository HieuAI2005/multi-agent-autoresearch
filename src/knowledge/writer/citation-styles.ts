/**
 * Citation Styles — Writer Knowledge Base
 *
 * Formatting rules for academic citations (APA, MLA, IEEE, Chicago, Harvard).
 */

export interface CitationStyle {
  name: string;
  shortName: string;
  inTextFormat: string;
  referenceFormat: Record<string, string>;
  useCase: string[];
}

export const CITATION_STYLES: Record<string, CitationStyle> = {
  apa: {
    name: "APA 7th Edition",
    shortName: "APA",
    inTextFormat: "(Author, Year) or Author (Year)",
    referenceFormat: {
      article: "Author, A. A., & Author, B. B. (Year). Title of article. Journal Name, Volume(Issue), pages. https://doi.org/xxxxx",
      book: "Author, A. A. (Year). Title of work: Capital letter also for subtitle. Publisher.",
      website: "Author, A. A. (Year, Month Day). Title of page. Site Name. https://url",
    },
    useCase: ["Psychology", "Education", "Social Sciences", "Business"],
  },
  mla: {
    name: "MLA 9th Edition",
    shortName: "MLA",
    inTextFormat: "(Author Page) or Author (Page)",
    referenceFormat: {
      article: "Author Last, First. \"Title of Article.\" Journal Name, vol. X, no. Y, Year, pp. XX-YY.",
      book: "Author Last, First. Title of Book. Publisher, Year.",
      website: "Author Last, First. \"Title of Page.\" Site Name, Publisher, Day Month Year, URL.",
    },
    useCase: ["Literature", "Languages", "Cultural Studies", "Humanities"],
  },
  chicago: {
    name: "Chicago 17th (Notes-Bibliography)",
    shortName: "Chicago",
    inTextFormat: "Footnote number or (Author Year)",
    referenceFormat: {
      article: "Author Last, First. \"Title of Article.\" Journal Name Volume, no. Issue (Year): pages. https://doi.org/xxxxx",
      book: "Author Last, First. Title of Book. Place: Publisher, Year.",
      website: "Author Last, First. \"Title of Page.\" Site Name. Accessed Month Day, Year. URL.",
    },
    useCase: ["History", "Arts", "Humanities", "Sciences"],
  },
  ieee: {
    name: "IEEE",
    shortName: "IEEE",
    inTextFormat: "[Number]",
    referenceFormat: {
      article: "[1] A. Author, \"Title of article,\" Journal Name, vol. X, no. Y, pp. XX-YY, Month Year.",
      book: "[1] A. Author, Title of Book, Xth ed. Place: Publisher, Year.",
      website: "[1] A. Author, \"Title of page.\" Accessed: Month Day, Year. [Online]. Available: URL",
    },
    useCase: ["Engineering", "Computer Science", "Physics", "Mathematics"],
  },
  harvard: {
    name: "Harvard",
    shortName: "Harvard",
    inTextFormat: "(Author, Year) or (Author, Year, p. XX)",
    referenceFormat: {
      article: "Author, A.A. (Year) 'Title of article', Journal Name, Volume(Issue), pp. XX-YY.",
      book: "Author, A.A. (Year) Title of book. Place: Publisher.",
      website: "Author, A.A. (Year) Title of page. Available at: URL (Accessed: Day Month Year).",
    },
    useCase: ["Business", "Economics", "Politics", "Management"],
  },
};

/**
 * Format a citation in a specific style
 */
export function formatCitation(
  style: keyof typeof CITATION_STYLES,
  type: "article" | "book" | "website",
  metadata: {
    authors: string[];
    year: number;
    title: string;
    journal?: string;
    volume?: string;
    issue?: string;
    pages?: string;
    publisher?: string;
    place?: string;
    url?: string;
    doi?: string;
    accessDate?: string;
  },
): string {
  const s = CITATION_STYLES[style];
  if (!s) return `Unknown style: ${style}`;

  const format = s.referenceFormat[type];
  if (!format) return `No format for type: ${type}`;

  return format
    .replace("Author", metadata.authors.join(", "))
    .replace("Author Last, First", formatAuthorsLastFirst(metadata.authors))
    .replace("Year", String(metadata.year))
    .replace("Title of Article", metadata.title)
    .replace("Title of Book", metadata.title)
    .replace("Title of Page", metadata.title)
    .replace("Journal Name", metadata.journal ?? "Journal")
    .replace("vol. X", metadata.volume ? `vol. ${metadata.volume}` : "")
    .replace("no. Y", metadata.issue ? `no. ${metadata.issue}` : "")
    .replace("pp. XX-YY", metadata.pages ? `pp. ${metadata.pages}` : "")
    .replace("Place", metadata.place ?? "s.l.")
    .replace("Publisher", metadata.publisher ?? "s.n.")
    .replace("https://doi.org/xxxxx", metadata.doi ? `https://doi.org/${metadata.doi}` : "")
    .replace("URL", metadata.url ?? "")
    .replace("Accessed: Month Day, Year", metadata.accessDate ? `Accessed: ${metadata.accessDate}` : "");
}

function formatAuthorsLastFirst(authors: string[]): string {
  return authors
    .map((a) => {
      const parts = a.trim().split(/\s+/);
      if (parts.length < 2) return a;
      const last = parts[parts.length - 1]!;
      const first = parts.slice(0, -1).join(" ");
      return `${last}, ${first}`;
    })
    .join(", & ");
}

/**
 * Detect which citation style to use based on field
 */
export function detectStyleFromField(field: string): string {
  const lower = field.toLowerCase();
  if (lower.includes("psychology") || lower.includes("education") || lower.includes("social")) return "apa";
  if (lower.includes("literature") || lower.includes("language")) return "mla";
  if (lower.includes("engineering") || lower.includes("computer") || lower.includes("physics")) return "ieee";
  if (lower.includes("business") || lower.includes("economics") || lower.includes("management")) return "harvard";
  if (lower.includes("history") || lower.includes("arts")) return "chicago";
  return "apa"; // default
}
