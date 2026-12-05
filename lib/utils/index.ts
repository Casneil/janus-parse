import type { HTMLElement as NodeHTMLElement } from "node-html-parser";

export type Config = {
  tagsToRemove?: string[];
  tagsToPreserve?: string[];
  preserveTagsWithAttrs?: string[];
  replaceTagContents?: Record<string, string>;
  replaceTagContentsWithAttrs?: string[];
  replaceTagContentsAsHtml?: boolean;
};

const defaultBlacklistTags = new Set(["script", "style"]);

export function validateText(text: string) {
  if (typeof text !== "string") {
    throw new TypeError(
      `\n======================================================\n=> ${text} recieved. String expected.\n======================================================`,
      { cause: `${text} is not of type string.` },
    );
  }
}

export function normalizeWhitespace(text = "") {
  return text.replace(new RegExp(String.raw`\s+`, "g"), " ").trim();
}

export function getTags(config: Config) {
  const removedTags = new Set(defaultBlacklistTags);
  const preservedTags = new Set<string>();
  const preserveTagsWithAttributes = new Set<string>(config.preserveTagsWithAttrs);
  const replaceTagContentsWithAttributes = new Set<string>(config.replaceTagContentsWithAttrs);

  const tagContentReplacements = new Map<string, string>();
  if (config.replaceTagContents) {
    const replaceTagContents = config.replaceTagContents;
    Object.keys(replaceTagContents).map((tag) => {
      tagContentReplacements.set(tag.toLowerCase(), replaceTagContents[tag]);
    });
  }

  if (config.tagsToRemove) {
    addBlackListTags(removedTags, config.tagsToRemove);
  }

  if (config.tagsToPreserve) {
    removeBlackListTags({
      removedTags,
      preservedTags,
      tagsToPreserve: config.tagsToPreserve,
    });
  }

  return {
    removedTags,
    preservedTags,
    preserveTagsWithAttrs: preserveTagsWithAttributes,
    replaceTagContentsWithAttrs: replaceTagContentsWithAttributes,
    tagContentReplacements,
    replaceTagContentsAsHtml: config.replaceTagContentsAsHtml ?? false,
  };
}
type SerializableNode = NodeHTMLElement | HTMLElement;

type SerializeParameters = {
  node: SerializableNode;
  removedTags: Set<string>;
  preservedTags: Set<string>;
  preserveTagsWithAttrs?: Set<string>;
  replaceTagContentsWithAttrs?: Set<string>;
  tagContentReplacements?: Map<string, string>;
  replaceTagContentsAsHtml?: boolean;
};
export function serialize({
  node,
  removedTags,
  preservedTags,
  preserveTagsWithAttrs,
  replaceTagContentsWithAttrs,
  tagContentReplacements,
  replaceTagContentsAsHtml,
}: SerializeParameters): string {
  if (!node) return "";

  if (node.nodeType === 3) {
    // DOM Text node => 3
    const rawText = getNodeProperty(node, "rawText");
    const text = getNodeProperty(node, "text");

    return rawText ?? text ?? node.textContent ?? "";
  }

  const tagName = getNodeProperty(node, "tagName") ?? "";
  const tag = tagName.toLowerCase();

  //  Completely ignore blacklisted tags
  if (removedTags.has(tag)) return "";

  const replacementMatchesAttributes =
    !replaceTagContentsWithAttrs ||
    replaceTagContentsWithAttrs.size === 0 ||
    hasMatchingAttribute(node, replaceTagContentsWithAttrs);
  const replacement = replacementMatchesAttributes ? tagContentReplacements?.get(tag) : undefined;
  if (replacement !== undefined) {
    if (replaceTagContentsAsHtml) {
      node.innerHTML = replacement;
    } else {
      node.textContent = replacement;
    }
  }

  const children = [...node.childNodes] as NodeHTMLElement[];
  function serializeChildren() {
    return children
      .map((child) =>
        serialize({
          node: child,
          removedTags,
          preservedTags,
          preserveTagsWithAttrs,
          replaceTagContentsWithAttrs,
          tagContentReplacements: replacement === undefined ? tagContentReplacements : undefined,
          replaceTagContentsAsHtml,
        }),
      )
      .join("");
  }

  if (preservedTags.has(tag)) {
    if (
      preserveTagsWithAttrs &&
      preserveTagsWithAttrs.size > 0 &&
      !hasMatchingAttribute(node, preserveTagsWithAttrs)
    ) {
      return serializeChildren();
    }

    const outerHTML = getNodeProperty(node, "outerHTML");
    return outerHTML ?? (typeof String(node) === "function" ? String(node) : undefined) ?? "";
  }

  return serializeChildren();
}

function sanitizeAttribute(attribute: string) {
  return attribute.replace(/\s+/g, " ").replace(/'/g, '"').trim();
}

function hasMatchingAttribute(node: SerializableNode, attributes: Set<string>) {
  const nodeType = "nodeType" in node ? node.nodeType : undefined;
  const rawAttributes =
    "rawAttrs" in node
      ? (node.rawAttrs ?? "")
      : nodeType === 1
        ? [...(node as Element).attributes].map(({ name, value }) => `${name}="${value}"`).join(" ")
        : "";
  const normalizedAttributes = sanitizeAttribute(rawAttributes);

  return (
    rawAttributes &&
    [...attributes].some(
      (attribute) =>
        Boolean(attribute.trim()) && normalizedAttributes.includes(sanitizeAttribute(attribute)),
    )
  );
}

function removeBlackListTags({
  removedTags,
  preservedTags,
  tagsToPreserve,
}: {
  removedTags: Set<string>;
  preservedTags: Set<string>;
  tagsToPreserve: string[];
}) {
  for (const tag of tagsToPreserve) {
    const normalized = tag.toLowerCase();
    removedTags.delete(normalized);
    preservedTags.add(normalized);
  }
}

function addBlackListTags(preserveTags: Set<string>, tagsToRemove: string[]) {
  for (const tag of tagsToRemove) {
    preserveTags.add(tag.toLowerCase());
  }
}

type LookupType = "outerHTML" | "text" | "rawText" | "tagName";
function getNodeProperty(
  node: SerializableNode,
  lookup: LookupType = "outerHTML",
): string | undefined {
  const targetNode = node;
  const value = (targetNode as Partial<Record<LookupType, string>>)[lookup];

  return value ?? undefined;
}
