type MonolithDeploymentWebhook = {
  events: string | null;
  secret: string | null;
  url: string | null;
};

type MonolithDeployResponse = {
  autoDeployEnabled: boolean;
  deployUrl: string | null;
  envCount: number | null;
  jenkinsJobName: string | null;
  name: string;
  projectId: string;
  queueItemId: number | null;
  queueUrl: string | null;
  repoProvider: string | null;
  status: string;
  webhook: MonolithDeploymentWebhook | null;
};

type JenkinsStreamMessage = {
  build?: number;
  /** What the backend calls `build`. */
  buildNumber?: number;
  chunk?: string;
  detail?: string;
  job?: string;
  message?: string;
  offset?: number;
  queueItemId?: number;
  result?: string;
  /** What the backend calls `chunk`. */
  text?: string;
  timestamp?: string;
  type?: "open" | "queued" | "log" | "heartbeat" | "done" | "error";
};

type JenkinsWsTokenResponse = {
  message?: string;
  token?: string;
  wsBaseUrl?: string;
};

export type {
  JenkinsStreamMessage,
  JenkinsWsTokenResponse,
  MonolithDeployResponse,
  MonolithDeploymentWebhook,
};
