import { Fragment, isValidElement, type ReactNode } from "react";

type Vars = Readonly<Record<string, string>>;
type Props = Record<string, unknown> & { children?: ReactNode };

/** Attributes SVG spells in camelCase; every other camelCase prop is a hyphenated presentation attribute. */
const CAMEL_ATTRIBUTES = new Set([
  "viewBox",
  "preserveAspectRatio",
  "gradientUnits",
  "gradientTransform",
  "patternUnits",
  "patternContentUnits",
  "patternTransform",
  "clipPathUnits",
  "maskUnits",
  "maskContentUnits",
  "markerWidth",
  "markerHeight",
  "markerUnits",
  "refX",
  "refY",
  "textLength",
  "lengthAdjust",
  "startOffset",
  "pathLength",
]);

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const hyphenate = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

function resolve(value: string, vars: Vars): string {
  return value.replace(/var\((--[\w-]+)\)/g, (match, name: string) =>
    Object.hasOwn(vars, name) ? resolve(vars[name], vars) : match,
  );
}

function attributes(props: Props, vars: Vars) {
  return Object.entries(props)
    .flatMap(([name, value]) => {
      if (name === "children" || value === undefined || value === null || value === false) return [];
      if (name === "style") {
        const css = Object.entries(value as Record<string, unknown>)
          .filter(([property, v]) => !property.startsWith("--") && v !== undefined && v !== null)
          .map(([property, v]) => `${hyphenate(property)}:${resolve(String(v), vars)}`)
          .join(";");
        return css ? [`style="${escape(css)}"`] : [];
      }
      const attribute =
        name === "className" ? "class" : CAMEL_ATTRIBUTES.has(name) ? name : hyphenate(name);
      return [`${attribute}="${escape(resolve(String(value), vars))}"`];
    })
    .join(" ");
}

function customProperties(props: Props, vars: Vars): Vars {
  const style = props.style as Record<string, unknown> | undefined;
  if (!style) return vars;
  const own = Object.entries(style).filter(([property]) => property.startsWith("--"));
  return own.length === 0 ? vars : { ...vars, ...Object.fromEntries(own.map(([k, v]) => [k, String(v)])) };
}

/**
 * Serialises a static SVG element tree (the puzzle previews) to markup, calling function components as it goes.
 * CSS custom properties set in a `style` are resolved into the `var()` references below them, with `vars` as the
 * outermost scope, because a rasteriser has no CSS cascade. Components must be synchronous and use no hooks.
 */
export function svgMarkup(node: ReactNode, vars: Vars = {}): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return escape(String(node));
  if (Array.isArray(node)) return node.map((child) => svgMarkup(child, vars)).join("");
  if (!isValidElement<Props>(node)) return "";
  const { type, props } = node;
  if (type === Fragment) return svgMarkup(props.children, vars);
  if (typeof type === "function") {
    return svgMarkup((type as (props: Props) => ReactNode)(props), vars);
  }
  if (typeof type !== "string") return "";
  const scope = customProperties(props, vars);
  const attrs = attributes(props, scope);
  const children = svgMarkup(props.children, scope);
  return `<${type}${attrs ? ` ${attrs}` : ""}>${children}</${type}>`;
}
