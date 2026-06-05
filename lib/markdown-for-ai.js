/**
 * Remove HTML comments from markdown before sending content to the model.
 * Use <!-- ... --> in skill and memory files for human-only notes.
 */
export function stripHumanComments(content) {
  return String(content ?? '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd();
}

export function prepareMarkdownForAi(content) {
  const stripped = stripHumanComments(content).trim();
  return stripped;
}
