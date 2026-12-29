/** Why a build failed, from a part of its log. Null when this part does not say so. */
export function detectJenkinsBuildFailure(chunk: string | null | undefined) {
  const content = chunk?.trim();
  if (!content) {
    return null;
  }

  // The pipeline's own explanations say more than the lines Jenkins adds after them
  const explained = content.match(
    /(?:No app found (?:at the top of the repository|in the folder ")|The app needs settings that were not given)[^\r\n]*/,
  );
  if (explained) {
    return explained[0].trim();
  }

  const finishedMatch = content.match(
    /Finished:\s*(FAILURE|ABORTED|UNSTABLE|NOT_BUILT)/i,
  );
  if (finishedMatch) {
    return `Jenkins finished with ${finishedMatch[1].toUpperCase()}.`;
  }

  if (/NoSuchMethodError/i.test(content)) {
    return "Jenkins pipeline failed with a NoSuchMethodError.";
  }

  if (/Pipeline error/i.test(content)) {
    return "Jenkins reported a pipeline error.";
  }

  if (/deployment blocked by .*security gate/i.test(content)) {
    return "Deployment blocked by security gate due to CRITICAL vulnerabilities.";
  }

  if (/script returned exit code\s+\d+/i.test(content)) {
    return "Jenkins pipeline exited with a non-zero status.";
  }

  return null;
}

// The step, time and command that Docker prints are in front of a real line. The command itself also contains these words.
const OWN_ERROR = /^(?:\[[^\]\n]*\] )?(?:#\d+ )?\d+\.\d+ ERROR: ((?:The build made no index\.html|A8S does not know)[^\r\n]*)/m;
const BUILD_ERRORS = [
  /Could not resolve "[^"\r\n]+" from "[^"\r\n]+"/,
  /Module not found: [^\r\n]+/,
  /error TS\d+: [^\r\n]+/,
  /npm error ERESOLVE [^\r\n]+/,
  /No matching distribution found for [^\r\n]+/,
  /\[ERROR\] [^\r\n]*\.java:\[\d+,\d+\] [^\r\n]+/,
];

/** The line of a whole log that tells a developer most about the failure. Null when there is none we know. */
export function findBuildFailureReason(log: string) {
  const known = detectJenkinsBuildFailure(log);
  if (known && !known.startsWith("Jenkins ")) {
    return known;
  }
  const line = OWN_ERROR.exec(log)?.[1] ?? BUILD_ERRORS.map((error) => error.exec(log)?.[0]).find(Boolean);
  return line ? line.trim().slice(0, 240) : null;
}
