/** Structured data for search engines. "<" is escaped so the text can never close the script early. */
export const Data = ({ of }: { of: object | null }) =>
  of && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(of).replace(/</g, "\\u003c") }} />;
