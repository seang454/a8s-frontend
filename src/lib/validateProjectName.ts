import { PROJECT_NAME_MAX_LENGTH,PROJECT_NAME_REGEX } from "@/types/micro-import-content";

export function validateProjectName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Project name is required.";
  if (trimmed.length < 2) return "Project name must be at least 2 characters.";
  if (trimmed.length > PROJECT_NAME_MAX_LENGTH)
    return `Project name must be ${PROJECT_NAME_MAX_LENGTH} characters or fewer.`;
  if (!PROJECT_NAME_REGEX.test(trimmed))
    return "Use only lowercase letters, numbers, and hyphens. Cannot start or end with a hyphen.";
  return null;
}