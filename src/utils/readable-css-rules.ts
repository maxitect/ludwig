/**
 * Every rule of the stylesheets whose rules the page may read. A cross-origin sheet (one an extension injects, say)
 * throws a `SecurityError` on `cssRules`, so it is skipped.
 */
export function readableCssRules(sheets: Iterable<Pick<CSSStyleSheet, "cssRules">>) {
  const rules: CSSRule[] = [];
  for (const sheet of sheets) {
    try {
      rules.push(...Array.from(sheet.cssRules));
    } catch {
      continue;
    }
  }
  return rules;
}
