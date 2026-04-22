function normalizeBooleanEnv(value: string | undefined) {
  const normalized = value?.trim().toLowerCase();

  if (!normalized) {
    return true;
  }

  return !["0", "false", "off", "no"].includes(normalized);
}

export const isHomeMascotEnabled = normalizeBooleanEnv(
  process.env.NEXT_PUBLIC_ENABLE_HOME_MASCOT,
);
