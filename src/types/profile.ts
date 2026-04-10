export type ProfilePersonalState = {
  firstName: string;
  lastName: string;
  displayName: string;
  email: string;
  jobTitle: string;
  department: string;
  bio: string;
};

export type ProfileLocaleState = {
  city: string;
  country: string;
  timezone: string;
  language: "English" | "Khmer";
  dateFormat: string;
};

export type ProfileProvider = "github" | "gitlab";

export type AccountLifecycleStatus = {
  deactivated: boolean;
  deactivatedAt: string | null;
  scheduledDeletionAt: string | null;
  daysUntilDeletion: number;
};

export type ProfileSnapshot = {
  userId: string;
  image: string | null;
  avatarVersion: string | null;
  createdAt: string | null;
  requiresReauth: boolean;
  linkedProviders: ProfileProvider[];
  personal: ProfilePersonalState;
  locale: ProfileLocaleState;
};

export type ProfileAvatarResponse = {
  hasAvatar: boolean;
  avatarVersion: string | null;
  image: string | null;
};
