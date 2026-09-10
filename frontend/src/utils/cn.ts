export function cn(
  ...classes: (string | undefined | null | boolean | { [key: string]: any })[]
) {
  const result: string[] = [];

  for (const item of classes) {
    if (!item) continue;
    if (typeof item === "string") {
      result.push(item);
    } else if (Array.isArray(item)) {
      result.push(cn(...item));
    } else if (typeof item === "object") {
      for (const [key, value] of Object.entries(item)) {
        if (value) {
          result.push(key);
        }
      }
    }
  }

  return result.join(" ");
}
