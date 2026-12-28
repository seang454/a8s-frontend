/**
 * Alerts for one project, such as a failed deployment, have no backend yet, so nothing could be saved or sent.
 * Set this to true once it answers /api/v1/alerts/projects/{id}/config. Alerts about clusters work: see alert-channels-client.
 */
export const PROJECT_ALERTS_READY: boolean = false;

export interface AlertChannel {
  id?: string;
  name: string;
  type: 'GOOGLE' | 'TELEGRAM';
  credential: string;
  secondaryCredential?: string;
  targetProject?: string;
}

export interface ProjectAlertConfig {
  projectId: string | null;
  projectName?: string;
  telegramEnabled: boolean;
  emailEnabled: boolean;
  backupAlertsEnabled: boolean;
  securityAlertsEnabled: boolean;
  telegramChannelName?: string;
  telegramChatId?: string;
  telegramBotToken?: string;
  emailAddress?: string;
}

export interface UserAlertConfig {
  quotaAlertsEnabled: boolean;
  globalSecurityAlertsEnabled: boolean;
}

export interface ClientResult<TData> {
  ok: boolean;
  data: TData | null;
  message: string | null;
  status: number;
}

async function createClientResult<TData>(response: Response): Promise<TData> {
  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }
  if (response.status === 204) return null as unknown as TData;
  return response.json();
}

export const alertsClient = {
  getChannels: async () => {
    const response = await fetch('/api/alerts/channels');
    return createClientResult<AlertChannel[]>(response);
  },
  
  createChannel: async (channel: AlertChannel) => {
    const response = await fetch('/api/alerts/channels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(channel)
    });
    return createClientResult<AlertChannel>(response);
  },

  updateChannel: async (channelId: string, channel: AlertChannel) => {
    const response = await fetch(`/api/alerts/channels/${channelId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(channel)
    });
    return createClientResult<AlertChannel>(response);
  },
  
  deleteChannel: async (channelId: string) => {
    const response = await fetch(`/api/alerts/channels/${channelId}`, {
      method: 'DELETE'
    });
    return createClientResult<void>(response);
  },
  
  getProjectConfig: async (projectId: string) => {
    const response = await fetch(`/api/alerts/projects/${projectId}/config`);
    return createClientResult<ProjectAlertConfig>(response);
  },
  
  updateProjectConfig: async (projectId: string, config: Partial<ProjectAlertConfig>) => {
    const response = await fetch(`/api/alerts/projects/${projectId}/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
    return createClientResult<ProjectAlertConfig>(response);
  },
  
  getAllProjectConfigs: async () => {
    const response = await fetch('/api/alerts/projects/configs');
    return createClientResult<ProjectAlertConfig[]>(response);
  },
  
  getUserConfig: async () => {
    const response = await fetch('/api/alerts/user-config');
    return createClientResult<UserAlertConfig>(response);
  },

  updateUserConfig: async (config: Partial<UserAlertConfig>) => {
    const response = await fetch('/api/alerts/user-config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
    return createClientResult<UserAlertConfig>(response);
  }
};
