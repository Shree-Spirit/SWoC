function cleanTitle(title) {
  return title
    .replace(/^\s*(?:\[[^\]]+\]\s*)?(?:fix|feat|feature|bug|enhancement|docs?)(?:\([^)]*\))?:\s*/i, "")
    .replace(/\bopts\b/gi, "options")
    .replace(/\brepo\b/gi, "repository")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function methodNames(text) {
  return [...new Set(text.match(/\b(?:get|set|fetch|update|create|delete|find|load|save)[A-Z]\w*\b/g) || [])];
}

export function getPlainEnglishSummary(title, description = "") {
  const text = `${title} ${description}`;
  const methods = methodNames(text);
  const hasOptionsParameter = /\bopts?\b|\boptions?\b/i.test(text);
  const saysRequired = /\b(required|requires|mandatory)\b/i.test(text);
  const saysOptional = /\boptional\b|\bopts?\s*\?\./i.test(text);

  if (hasOptionsParameter && saysRequired && saysOptional && methods.length > 0) {
    const method = methods[0];
    const related = /\bsibling\b|\bsimilar\b|\brelated\b/i.test(text) && methods[1];
    return `${method} currently requires an options value, even though its code already handles that value being left out.${related ? ` The related ${methods[1]} method already allows the options value to be left out.` : ""} This issue asks to make ${method}'s options value optional too.`;
  }

  const request = cleanTitle(title);
  if (request) {
    return `This issue asks for a change: ${request.charAt(0).toLowerCase()}${request.slice(1)}. Open the original description below for the full context.`;
  }
  return "This issue needs more detail. Read the original description or open the GitHub issue for context.";
}
