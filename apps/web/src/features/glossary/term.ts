export interface TermLink {
  label: string;
  href: string;
}

/** Text may have code in backticks. */
export interface Term {
  /** Its address on the page, which other pages link to, so don't rename it. */
  slug: string;
  name: string;
  /** Other names people search for. */
  aka?: string;
  definition: string;
  /** A concrete case, with numbers or names where they help. */
  example: string;
  /** Other terms, by slug. */
  related: readonly string[];
  /** The article that explains it in full. Shown once it's published. */
  article?: string;
  /** Somewhere on this site to see or practise it. */
  link?: TermLink;
}
