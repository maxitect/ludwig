import type { CSSProperties, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { svgMarkup } from "./svg-markup";

function Cell({ children }: { children?: ReactNode }) {
  return (
    <>
      <rect width={10} height={10} className="fill-paper stroke-ink" strokeWidth={0.6} />
      {children}
    </>
  );
}

describe("svgMarkup", () => {
  it("calls components, flattens fragments and arrays, and hyphenates presentation attributes", () => {
    const markup = svgMarkup(
      <svg viewBox="0 0 10 10" aria-hidden="true">
        <Cell>
          {[1, 2].map((n) => (
            <text key={n} textAnchor="middle" dominantBaseline="central">
              {n}
            </text>
          ))}
          {false}
          {null}
        </Cell>
      </svg>,
    );
    expect(markup).toBe(
      '<svg viewBox="0 0 10 10" aria-hidden="true">' +
        '<rect width="10" height="10" class="fill-paper stroke-ink" stroke-width="0.6"></rect>' +
        '<text text-anchor="middle" dominant-baseline="central">1</text>' +
        '<text text-anchor="middle" dominant-baseline="central">2</text>' +
        "</svg>",
    );
  });

  it("resolves custom properties from enclosing styles and the outer scope", () => {
    const style = { "--piece-fill": "var(--color-paper)", strokeWidth: 1.5 } as CSSProperties;
    const markup = svgMarkup(
      <svg style={style}>
        <path style={{ fill: "var(--piece-fill)", stroke: "var(--unknown)" }} />
      </svg>,
      { "--color-paper": "#E9E4DE" },
    );
    expect(markup).toBe(
      '<svg style="stroke-width:1.5"><path style="fill:#E9E4DE;stroke:var(--unknown)"></path></svg>',
    );
  });

  it("escapes text and attribute values", () => {
    expect(svgMarkup(<text data-x={'a"b'}>{"<&>"}</text>)).toBe(
      '<text data-x="a&quot;b">&lt;&amp;&gt;</text>',
    );
  });
});
