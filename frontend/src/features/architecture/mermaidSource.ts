/** Clean up model-written diagram source before Mermaid parses it */
export function normalizeMermaidSource(source: string) {
  const unfenced = source
    .replace(/^```(?:mermaid)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return isFlowchart(unfenced) ? quoteEdgeLabels(unfenced) : unfenced;
}

/** First non-blank, non-comment line declares a flowchart */
function isFlowchart(source: string) {
  const header = source.split('\n').find((line) => line.trim() && !line.trim().startsWith('%%'));
  return /^\s*(?:flowchart|graph)\b/i.test(header ?? '');
}

/** An arrow (`-->`, `-.->`, `==>`, `---`, `--o`, `~~~`, …) followed by a `|label|` */
const EDGE_LABEL = /([-=.~]{2,}[>ox]?\s*)\|([^|\n]*)\|/g;

/** Characters Mermaid reads as shape or label syntax when they appear in an unquoted label */
const SPECIAL = /[[\]{}()<>"]/;

/**
 * Quote edge labels like `-->|links[]|`, which Mermaid otherwise rejects
 * because it reads the `[` as the start of a node shape.
 */
function quoteEdgeLabels(source: string) {
  return source.replace(EDGE_LABEL, (match, arrow: string, label: string) => {
    const text = label.trim();
    if (!SPECIAL.test(text) || /^".*"$/.test(text)) return match;
    return `${arrow}|"${text.replace(/"/g, '#quot;')}"|`;
  });
}
