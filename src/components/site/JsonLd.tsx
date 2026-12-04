/** JSON-LD als <script type="application/ld+json">. "<" wird escaped, damit kein </script> eingeschleust werden kann. */
export function JsonLd({ data }: { data: unknown }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
