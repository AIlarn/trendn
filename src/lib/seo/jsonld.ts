// Safe JSON-LD serialisation - blueprint ch. 10.2.
// A value containing "</script>" or U+2028 cannot break out of the script block.
export function jsonLdProps(data: unknown): { dangerouslySetInnerHTML: { __html: string } } {
  const json = JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  return { dangerouslySetInnerHTML: { __html: json } };
}
