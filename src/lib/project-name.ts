export const MAX_PROJECT_NAME_LENGTH = 32;

/** The same rule as ProjectNames in the backend: the name is part of the web address of the app. */
export function isValidProjectName(name: string) {
  return name.length <= MAX_PROJECT_NAME_LENGTH && /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name);
}

/** Makes a usable name out of the name of a repository or file. */
export function toProjectName(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^[^a-z]+/, "")
      .slice(0, MAX_PROJECT_NAME_LENGTH)
      .replace(/-+$/, "") || "my-app"
  );
}
