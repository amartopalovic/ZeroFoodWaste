// Finds the text anywhere, in upper and lower case. Characters that have a meaning in a
// pattern, such as . * ( are searched for as they are.
export function toSearchPattern(text: string) {
  const escaped = text
    .replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')
    // MongoDB refuses a pattern that contains this character itself.
    .replaceAll('\0', '\\x00')
  return new RegExp(escaped, 'i')
}
