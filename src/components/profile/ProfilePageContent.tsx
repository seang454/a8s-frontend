"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { DashboardSignOutButton } from "@/components/auth/DashboardSignOutButton";
import { RepoProviderMark } from "@/components/dashboard/RepoProviderMark";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Field,
  SettingsList,
  SettingsRow,
  SettingsSection,
} from "@/components/ui/settings-section";
import { Skeleton } from "@/components/ui/skeleton";

import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useLocale } from "@/hooks/useLocale";
import { signInWithKeycloak, signOutCompletely } from "@/lib/auth-client";
import { getSidebarCopy } from "@/lib/i18n/sidebarCopy";
import {
  beginCurrentProfileProviderLink,
  deactivateCurrentProfileAccount,
  disconnectCurrentProfileProvider,
  getCurrentProfileProviderAccess,
  isProfileSessionExpiredResult,
} from "@/lib/profile-client";
import { selectProfileState } from "@/store/selectors/profile-selectors";
import {
  deleteProfileAvatar,
  discardProfileLocaleChanges,
  discardProfilePersonalChanges,
  loadCurrentProfile,
  resetProfileState,
  saveCurrentProfile,
  setProfileAvatarPreview,
  setProfileLocaleField,
  setProfilePersonalField,
  uploadProfileAvatar,
} from "@/store/slices/profile-slice";
import type { AppLocale } from "@/types/i18n";
import type {
  ProfileLocaleState as LocaleFormState,
  ProfilePersonalState as PersonalFormState,
  ProfileProvider,
} from "@/types/profile";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

type ConnectedAccount = {
  id: "github" | "gitlab";
  label: string;
  subtitle: string;
  connected: boolean;
  actionLabel: string;
  accessLevel: "public" | "private";
};

type FeedbackState = {
  tone: "success" | "error";
  text: string;
  previewable?: boolean;
  previewTarget?: "overview" | "avatar";
} | null;

const MAX_PROFILE_AVATAR_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_PROFILE_AVATAR_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

function getInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("")
      .slice(0, 2) || "A8"
  );
}

function joinNonEmpty(
  values: Array<string | null | undefined>,
  separator: string,
) {
  return values
    .map((value) => value?.trim() ?? "")
    .filter(Boolean)
    .join(separator);
}

function toLocaleValue(language: LocaleFormState["language"]): AppLocale {
  return language === "Khmer" ? "KH" : "EN";
}

function formatMemberSince(createdAt: string | null) {
  if (!createdAt) {
    return "Unknown";
  }

  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(date);
}

function buildConnectedAccounts(
  linkedProviders: ProfileProvider[],
  accessLevels: Record<ProfileProvider, "public" | "private">,
) {
  return (
    [
      {
        id: "github",
        label: "GitHub",
        subtitle: "Repository access and deployment sync",
        connected: linkedProviders.includes("github"),
        accessLevel: accessLevels.github,
      },
      {
        id: "gitlab",
        label: "GitLab",
        subtitle: "Mirror pipelines and fallback repository sync",
        connected: linkedProviders.includes("gitlab"),
        accessLevel: accessLevels.gitlab,
      },
    ] as const
  ).map((account) => ({
    ...account,
    actionLabel: account.connected ? "Disconnect" : "Connect",
  })) satisfies ConnectedAccount[];
}

function Avatar({ name, image }: { name: string; image?: string | null }) {
  return (
    <span
      className="grid size-20 place-items-center rounded-full bg-(--app-surface-strong) bg-cover bg-center text-2xl font-semibold text-(--app-text-soft)"
      style={image ? { backgroundImage: `url(${image})` } : undefined}
    >
      {image ? null : getInitials(name)}
    </span>
  );
}

function SaveActions({
  dirty,
  onDiscard,
  onSave,
  saving,
}: {
  dirty: boolean;
  onDiscard: () => void;
  onSave: () => void;
  saving: boolean;
}) {
  const { t } = useDashboardI18n();
  const disabled = saving || !dirty;

  return (
    <div className="mt-6 flex flex-wrap justify-end gap-2.5">
      <button
        type="button"
        onClick={onDiscard}
        disabled={disabled}
        className="a8s-btn-glass h-9 px-4 text-[13px]"
      >
        {t("Discard")}
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={disabled}
        className="a8s-btn-primary h-9 px-4 text-[13px]"
      >
        {saving ? t("Saving...") : t("Save changes")}
      </button>
    </div>
  );
}

function FormSelect({
  id,
  value,
  onChange,
  options,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<{ label: string; value: string }>;
}) {
  const { t } = useDashboardI18n();
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full pl-4">
        <SelectValue placeholder={t("Select")} />
      </SelectTrigger>
      <SelectContent>
        {/* A saved value outside the usual list still has to show up. */}
        {value && !options.some((option) => option.value === value) ? (
          <SelectItem value={value}>{value}</SelectItem>
        ) : null}
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {t(option.label)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ConnectedAccountRow({
  account,
  busy,
  disabled,
  onAccess,
  onAction,
}: {
  account: ConnectedAccount;
  busy: boolean;
  disabled?: boolean;
  onAccess: (provider: ProfileProvider) => void;
  onAction: (provider: ProfileProvider) => void;
}) {
  const { t } = useDashboardI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-(--app-border) py-4 first:pt-0 last:border-b-0 last:pb-0">
      <div className="flex min-w-0 items-center gap-3.5">
        <RepoProviderMark provider={account.id} />
        <div className="grid min-w-0 grid-cols-1 gap-0.5">
          <span className="text-[13.5px] font-medium text-content">{account.label}</span>
          <span className="text-[13px] text-muted">
            {account.connected ? (
              <>
                <span className="font-medium text-emerald-700 dark:text-emerald-300">
                  {t("Connected")}
                </span>
                {" · "}
                {account.accessLevel === "private" ? t("Private allowed") : t("Public only")}
              </>
            ) : (
              t(account.subtitle)
            )}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {account.connected ? (
          <button
            type="button"
            onClick={() => onAccess(account.id)}
            disabled={busy || disabled}
            className="a8s-btn-glass h-9 px-4 text-[13px]"
          >
            {t("Repository access")}
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => onAction(account.id)}
          disabled={busy || disabled}
          className="a8s-btn-glass h-9 px-4 text-[13px]"
        >
          {t(
            busy
              ? account.connected
                ? "Disconnecting..."
                : "Connecting..."
              : account.actionLabel,
          )}
        </button>
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  const { t } = useDashboardI18n();
  return (
    <div role="status" aria-label={t("Loading profile data from backend...")} className="grid grid-cols-1 gap-6">
      <div className="flex items-center gap-5">
        <Skeleton className="size-20 rounded-full" />
        <div className="grid grid-cols-1 gap-2.5">
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-3.5 w-60" />
        </div>
      </div>
      <SettingsList>
        {[4, 5, 2].map((fields) => (
          <div
            key={fields}
            className="grid gap-x-12 gap-y-5 p-5 sm:p-7 lg:grid-cols-[minmax(200px,260px)_minmax(0,1fr)]"
          >
            <div className="grid content-start gap-2.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-48" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: fields }, (_, index) => (
                <Skeleton key={index} className="h-9 rounded-full" />
              ))}
            </div>
          </div>
        ))}
      </SettingsList>
    </div>
  );
}

export function ProfilePageContent() {
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const { locale, setLocale } = useLocale();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const localeOptions = [
    { label: "Asia/Phnom Penh (UTC+7)", value: "Asia/Phnom Penh" },
    { label: "Asia/Bangkok (UTC+7)", value: "Asia/Bangkok" },
    { label: "Asia/Singapore (UTC+8)", value: "Asia/Singapore" },
    { label: "UTC", value: "UTC" },
  ] as const;
  const languageOptions = [
    { label: "English", value: "English" },
    { label: "Khmer", value: "Khmer" },
  ] as const;
  const dateFormatOptions = [
    { label: "DD/MM/YYYY", value: "DD/MM/YYYY" },
    { label: "MM/DD/YYYY", value: "MM/DD/YYYY" },
    { label: "YYYY-MM-DD", value: "YYYY-MM-DD" },
  ] as const;

  const {
    cacheUserId,
    userId,
    hasLoadedProfile,
    image,
    loadedFromCache,
    createdAt,
    requiresReauth,
    linkedProviders,
    loadingProfile,
    savedPersonal,
    personal,
    savedLocale: savedLocaleForm,
    locale: localeForm,
    savingPersonal,
    savingLocale,
    uploadingAvatar,
    deletingAvatar,
  } = useAppSelector(selectProfileState);
  const [activeProviderAction, setActiveProviderAction] =
    useState<ProfileProvider | null>(null);
  const [providerAccessLevels, setProviderAccessLevels] = useState<Record<ProfileProvider, "public" | "private">>({
    github: "public",
    gitlab: "public",
  });
  const [backendConnectedProviders, setBackendConnectedProviders] = useState<ProfileProvider[]>([]);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteDialogError, setDeleteDialogError] = useState<string | null>(
    null,
  );
  const sidebarCopy = getSidebarCopy(locale);
  const requestedProfileLoadRef = useRef(false);
  const optimisticAvatarUrlRef = useRef<string | null>(null);
  const feedbackToastIdRef = useRef<string | number | null>(null);
  const [avatarPreviewOpen, setAvatarPreviewOpen] = useState(false);
  const [optimisticAvatarUrl, setOptimisticAvatarUrl] = useState<string | null>(
    null,
  );
  const displayedAvatarImage = optimisticAvatarUrl ?? image;

  const hasResolvedBackendProfile =
    userId.trim().length > 0 ||
    personal.displayName.trim().length > 0 ||
    personal.email.trim().length > 0 ||
    createdAt !== null ||
    linkedProviders.length > 0;
  const showInitialLoadingState =
    (!hasLoadedProfile || loadingProfile) && !hasResolvedBackendProfile;
  const personalDirty =
    JSON.stringify(personal) !== JSON.stringify(savedPersonal);
  const localeDirty =
    JSON.stringify(localeForm) !== JSON.stringify(savedLocaleForm);
  const effectiveLinkedProviders = Array.from(
    new Set([...linkedProviders, ...backendConnectedProviders]),
  );
  const accounts = buildConnectedAccounts(effectiveLinkedProviders, providerAccessLevels);
  const displayProfileName =
    personal.displayName.trim() ||
    joinNonEmpty([personal.firstName, personal.lastName], " ") ||
    sidebarCopy.common.a8sUser;
  const displayProfileEmail =
    personal.email.trim() || sidebarCopy.common.signedInUser;
  const memberSince = formatMemberSince(createdAt);
  const dismissFeedbackToast = useCallback(() => {
    if (feedbackToastIdRef.current !== null) {
      toast.dismiss(feedbackToastIdRef.current);
      feedbackToastIdRef.current = null;
    }
  }, []);

  const clearOptimisticAvatarPreview = useCallback(() => {
    if (optimisticAvatarUrlRef.current) {
      URL.revokeObjectURL(optimisticAvatarUrlRef.current);
      optimisticAvatarUrlRef.current = null;
    }

    setOptimisticAvatarUrl(null);
    dispatch(setProfileAvatarPreview(null));
  }, [dispatch]);


  const showFeedback = useCallback(
    (nextFeedback: FeedbackState) => {
      if (!nextFeedback) {
        dismissFeedbackToast();
        return;
      }

      dismissFeedbackToast();

      if (nextFeedback.tone === "error") {
        toast.error(nextFeedback.text, {
          description: nextFeedback.tone === "error" ? translateNow("Update failed") : translateNow("Saved"),
          duration: 5000,
        });
      } else {
        toast.success(nextFeedback.text, {
          description: translateNow("Saved"),
          duration: 3200,
        });
      }

    },
    [dismissFeedbackToast],
  );

  useEffect(() => {
    if (
      (hasLoadedProfile && !loadedFromCache && !requiresReauth) ||
      requestedProfileLoadRef.current
    ) {
      return;
    }

    requestedProfileLoadRef.current = true;
    let active = true;

    async function loadProfile() {
      const result = await dispatch(loadCurrentProfile(cacheUserId));

      if (!active) {
        return;
      }

      if (!result.ok) {
        if (result.message) {
          showFeedback({
            tone: "error",
            text: result.message,
          });
        }
        return;
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [
    cacheUserId,
    dispatch,
    hasLoadedProfile,
    loadedFromCache,
    requiresReauth,
    showFeedback,
  ]);

  const refreshProviderStates = useCallback(async () => {
    const providers: ProfileProvider[] = ["github", "gitlab"];
    const entries = await Promise.all(
      providers.map(async (provider) => {
        const result = await getCurrentProfileProviderAccess(provider);
        const connected = Boolean(result.ok && result.data?.status === "ready");
        const access =
          result.ok && result.data?.accessLevel === "private" ? "private" : "public";
        return { provider, connected, access } as const;
      }),
    );

    setBackendConnectedProviders(
      entries.filter((e) => e.connected).map((e) => e.provider),
    );
    setProviderAccessLevels({
      github: entries.find((e) => e.provider === "github")?.access ?? "public",
      gitlab: entries.find((e) => e.provider === "gitlab")?.access ?? "public",
    });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (!code) {
      return;
    }

    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("code");
    cleanUrl.searchParams.delete("state");
    window.history.replaceState(null, "", `${cleanUrl.pathname}${cleanUrl.search}`);

    void (async () => {
      setActiveProviderAction("gitlab");
      try {
        const res = await fetch("/api/git-integrations/gitlab", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            redirectUri: `${window.location.origin}/profile`,
            accessLevel: "private",
          }),
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { message?: string } | null;
          showFeedback({
            tone: "error",
            text: body?.message || "Failed to complete GitLab connection.",
          });
          return;
        }
        await refreshProviderStates();
        showFeedback({ tone: "success", text: "Connected GitLab." });
      } finally {
        setActiveProviderAction(null);
      }
    })();
  }, [refreshProviderStates, showFeedback]);

  useEffect(() => {
    void refreshProviderStates();
  }, [linkedProviders, refreshProviderStates]);

  useEffect(() => {
    return () => {
      if (feedbackToastIdRef.current !== null) {
        toast.dismiss(feedbackToastIdRef.current);
        feedbackToastIdRef.current = null;
      }

      clearOptimisticAvatarPreview();
    };
  }, [clearOptimisticAvatarPreview]);

  useEffect(() => {
    if (!optimisticAvatarUrl || uploadingAvatar || !image) {
      return undefined;
    }

    let cancelled = false;
    const nextImage = new window.Image();

    nextImage.onload = () => {
      if (!cancelled) {
        clearOptimisticAvatarPreview();
      }
    };

    nextImage.onerror = () => {
      if (cancelled) {
        return;
      }

      window.setTimeout(() => {
        if (!cancelled) {
          clearOptimisticAvatarPreview();
        }
      }, 180);
    };

    nextImage.src = image;

    return () => {
      cancelled = true;
    };
  }, [clearOptimisticAvatarPreview, image, optimisticAvatarUrl, uploadingAvatar]);

  useEffect(() => {
    if (!avatarPreviewOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAvatarPreviewOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [avatarPreviewOpen]);

  function updatePersonal<K extends keyof PersonalFormState>(
    key: K,
    value: PersonalFormState[K],
  ) {
    dispatch(
      setProfilePersonalField({
        key,
        value,
      }),
    );
  }

  function updateLocale<K extends keyof LocaleFormState>(
    key: K,
    value: LocaleFormState[K],
  ) {
    dispatch(
      setProfileLocaleField({
        key,
        value,
      }),
    );
  }

  async function redirectToProfileSignIn(message?: string) {
    showFeedback({
      tone: "error",
      text:
        message || "Your profile session expired. Redirecting to sign in again.",
    });
    await signInWithKeycloak("/profile");
  }

  async function handleSavePersonal() {
    const result = await dispatch(saveCurrentProfile("personal"));

    if (!result.ok) {
      if (isProfileSessionExpiredResult(result)) {
        await redirectToProfileSignIn();
        return;
      }

      showFeedback({
        tone: "error",
        text: result.message || "Failed to save the current profile.",
      });
      return;
    }

    showFeedback({
      tone: "success",
      text: "Personal details saved.",
      previewable: true,
      previewTarget: "overview",
    });
  }

  function handleDiscardPersonal() {
    dispatch(discardProfilePersonalChanges());
  }

  async function handleSaveLocale() {
    const result = await dispatch(saveCurrentProfile("locale"));

    if (!result.ok || !result.data) {
      if (isProfileSessionExpiredResult(result)) {
        await redirectToProfileSignIn();
        return;
      }

      showFeedback({
        tone: "error",
        text: result.message || "Failed to save locale settings.",
      });
      return;
    }

    setLocale(toLocaleValue(result.data.locale.language));
    showFeedback({
      tone: "success",
      text: "Locale settings saved.",
      previewable: true,
      previewTarget: "overview",
    });
  }

  function handleDiscardLocale() {
    dispatch(discardProfileLocaleChanges());
  }

  async function handleAvatarSelection(file: File | null) {
    if (!file) {
      return;
    }

    if (!ALLOWED_PROFILE_AVATAR_TYPES.includes(file.type as (typeof ALLOWED_PROFILE_AVATAR_TYPES)[number])) {
      showFeedback({
        tone: "error",
        text: "Avatar images must be JPEG, PNG, or WebP.",
      });
      return;
    }

    if (file.size > MAX_PROFILE_AVATAR_SIZE_BYTES) {
      showFeedback({
        tone: "error",
        text: "Avatar image is too large. Choose a file 2 MB or smaller.",
      });
      return;
    }

    clearOptimisticAvatarPreview();
    const localPreviewUrl = URL.createObjectURL(file);
    optimisticAvatarUrlRef.current = localPreviewUrl;
    setOptimisticAvatarUrl(localPreviewUrl);
    dispatch(setProfileAvatarPreview(localPreviewUrl));

    const result = await dispatch(uploadProfileAvatar(file));

    if (!result.ok) {
      clearOptimisticAvatarPreview();
      if (isProfileSessionExpiredResult(result)) {
        await redirectToProfileSignIn(
          "Your profile session expired. Redirecting to sign in again before updating your avatar.",
        );
        return;
      }

      showFeedback({
        tone: "error",
        text: result.message || "Failed to upload the avatar image.",
      });
      return;
    }

    showFeedback({
      tone: "success",
      text: "Avatar updated.",
      previewable: true,
      previewTarget: "avatar",
    });
  }

  async function handleDeleteAvatar() {
    setAvatarPreviewOpen(false);
    clearOptimisticAvatarPreview();
    const result = await dispatch(deleteProfileAvatar());

    if (!result.ok) {
      if (isProfileSessionExpiredResult(result)) {
        await redirectToProfileSignIn(
          "Your profile session expired. Redirecting to sign in again before removing your avatar.",
        );
        return;
      }

      showFeedback({
        tone: "error",
        text: result.message || "Failed to delete the avatar image.",
      });
      return;
    }

    showFeedback({
      tone: "success",
      text: "Avatar removed.",
      previewable: true,
      previewTarget: "overview",
    });
  }

  async function handleProviderLink(provider: ProfileProvider, accessLevel: "public" | "private") {
    setActiveProviderAction(provider);

    const currentAccount = accounts.find((account) => account.id === provider);

    if (!currentAccount) {
      setActiveProviderAction(null);
      return;
    }

    if (!currentAccount.connected || accessLevel !== currentAccount.accessLevel) {
      const result = await beginCurrentProfileProviderLink(provider, accessLevel);

      if (!result.ok || !result.data?.url) {
        if (isProfileSessionExpiredResult(result)) {
          await redirectToProfileSignIn();
          setActiveProviderAction(null);
          return;
        }

        showFeedback({
          tone: "error",
          text: result.message || `Failed to connect ${currentAccount.label}.`,
        });
        setActiveProviderAction(null);
        return;
      }

      window.location.assign(result.data.url);
      return;
    }

    setActiveProviderAction(null);
  }

  async function handleProviderAction(provider: ProfileProvider) {
    const currentAccount = accounts.find((account) => account.id === provider);

    if (!currentAccount) {
      setActiveProviderAction(null);
      return;
    }

    if (!currentAccount.connected) {
      void handleProviderLink(provider, "private");
      return;
    }

    setActiveProviderAction(provider);

    const result = await disconnectCurrentProfileProvider(provider);

    if (!result.ok) {
      if (isProfileSessionExpiredResult(result)) {
        await redirectToProfileSignIn();
        setActiveProviderAction(null);
        return;
      }

      showFeedback({
        tone: "error",
        text: result.message || `Failed to disconnect ${currentAccount.label}.`,
      });
      setActiveProviderAction(null);
      return;
    }

    const refreshedProfile = await dispatch(loadCurrentProfile(cacheUserId));

    if (!refreshedProfile.ok) {
      if (isProfileSessionExpiredResult(refreshedProfile)) {
        await redirectToProfileSignIn();
        setActiveProviderAction(null);
        return;
      }

      showFeedback({
        tone: "error",
        text:
          refreshedProfile.message ||
          `Disconnected ${currentAccount.label}, but failed to refresh the profile state.`,
      });
      setActiveProviderAction(null);
      return;
    }

    showFeedback({
      tone: "success",
      text: `${currentAccount.label} disconnected.`,
      previewable: true,
      previewTarget: "overview",
    });
    setActiveProviderAction(null);
  }

  async function handleDeleteAccount() {
    setDeleteDialogError(null);
    setDeleteDialogOpen(true);
  }

  function handleDeleteDialogClose() {
    if (deletingAccount) {
      return;
    }

    setDeleteDialogOpen(false);
    setDeleteDialogError(null);
  }

  async function handleDeleteDialogConfirm() {
    if (requiresReauth) {
      await signInWithKeycloak("/profile");
      return;
    }

    setDeletingAccount(true);
    setDeleteDialogError(null);

    const result = await deactivateCurrentProfileAccount();

    if (!result.ok) {
      if (isProfileSessionExpiredResult(result)) {
        setDeletingAccount(false);
        setDeleteDialogError(
          "Your profile session expired. Sign in again to finish deactivating this account.",
        );
        await redirectToProfileSignIn();
        return;
      }

      const errorMessage =
        result.message || "Failed to deactivate the current account.";
      setDeleteDialogError(errorMessage);
      showFeedback({
        tone: "error",
        text: errorMessage,
      });
      setDeletingAccount(false);
      return;
    }

    dispatch(resetProfileState());
    await signOutCompletely("/home");
  }


  if (showInitialLoadingState) {
    return <ProfileSkeleton />;
  }

  const avatarBusy = uploadingAvatar || deletingAvatar;

  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <button
          type="button"
          aria-label={displayedAvatarImage ? t("Avatar preview") : t("Upload avatar")}
          onClick={() => {
            if (displayedAvatarImage) {
              setAvatarPreviewOpen(true);
              return;
            }
            avatarInputRef.current?.click();
          }}
          className={`rounded-full border-0 bg-transparent p-0 ${displayedAvatarImage ? "cursor-zoom-in" : "cursor-pointer"}`}
        >
          <Avatar name={displayProfileName} image={displayedAvatarImage} />
        </button>
        <input
          className="hidden"
          ref={avatarInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            const selectedFile = event.target.files?.[0] || null;
            void handleAvatarSelection(selectedFile);
            event.currentTarget.value = "";
          }}
        />
        <div className="grid min-w-0 flex-1 basis-60 gap-0.5">
          <h2 className="m-0 truncate text-2xl font-semibold leading-tight tracking-[-0.015em] text-content">
            {displayProfileName}
          </h2>
          <p className="m-0 truncate text-[13.5px] text-soft">{displayProfileEmail}</p>
          <p className="m-0 text-[13px] text-muted">
            {loadingProfile
              ? t("Refreshing saved profile...")
              : createdAt
                ? t("Member since {0}", [memberSince])
                : null}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {displayedAvatarImage ? (
            <button
              type="button"
              onClick={() => void handleDeleteAvatar()}
              disabled={avatarBusy}
              className="a8s-btn-glass h-9 px-4 text-[13px]"
            >
              {deletingAvatar ? t("Removing...") : t("Remove")}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            disabled={avatarBusy}
            className="a8s-btn-glass h-9 px-4 text-[13px]"
          >
            {uploadingAvatar
              ? t("Uploading...")
              : displayedAvatarImage
                ? t("Replace avatar")
                : t("Upload avatar")}
          </button>
        </div>
      </header>

      <SettingsList>
        <SettingsSection
          id="profile-personal"
          title={t("Personal information")}
          description={t("How teammates see you across projects and workspaces.")}
        >
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <Field label={t("First name")} htmlFor="profile-first-name">
              <input
                id="profile-first-name"
                className="a8s-form-input"
                value={personal.firstName}
                onChange={(event) => updatePersonal("firstName", event.target.value)}
                placeholder={t("e.g. Jane")}
              />
            </Field>
            <Field label={t("Last name")} htmlFor="profile-last-name">
              <input
                id="profile-last-name"
                className="a8s-form-input"
                value={personal.lastName}
                onChange={(event) => updatePersonal("lastName", event.target.value)}
                placeholder={t("e.g. Doe")}
              />
            </Field>
            <Field label={t("Display name")} htmlFor="profile-display-name">
              <input
                id="profile-display-name"
                className="a8s-form-input"
                value={personal.displayName}
                onChange={(event) => updatePersonal("displayName", event.target.value)}
                placeholder={t("e.g. Jane D.")}
              />
            </Field>
            <Field
              label={t("Email address")}
              htmlFor="profile-email"
              hint={t("Managed by Keycloak for this account.")}
            >
              <input
                id="profile-email"
                className="a8s-form-input disabled:cursor-not-allowed disabled:opacity-65"
                value={personal.email}
                disabled
                readOnly
              />
            </Field>
            <Field label={t("Job title")} htmlFor="profile-job-title">
              <input
                id="profile-job-title"
                className="a8s-form-input"
                value={personal.jobTitle}
                onChange={(event) => updatePersonal("jobTitle", event.target.value)}
                placeholder={t("e.g. Software Engineer")}
              />
            </Field>
            <Field label={t("Department")} htmlFor="profile-department">
              <input
                id="profile-department"
                className="a8s-form-input"
                value={personal.department}
                onChange={(event) => updatePersonal("department", event.target.value)}
                placeholder={t("e.g. Engineering")}
              />
            </Field>
            <Field label={t("Bio")} htmlFor="profile-bio" className="sm:col-span-2">
              <textarea
                id="profile-bio"
                className="a8s-form-input min-h-24 resize-y"
                rows={3}
                value={personal.bio}
                onChange={(event) => updatePersonal("bio", event.target.value)}
                placeholder={t("Write a short bio...")}
              />
            </Field>
          </div>
          <SaveActions
            dirty={personalDirty}
            onDiscard={handleDiscardPersonal}
            onSave={() => void handleSavePersonal()}
            saving={savingPersonal}
          />
        </SettingsSection>

        <SettingsSection
          id="profile-address"
          title={t("Address and locale")}
          description={t("Sets the language, times and dates you see in A8S.")}
        >
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <Field label={t("City")} htmlFor="profile-city">
              <input
                id="profile-city"
                className="a8s-form-input"
                value={localeForm.city}
                onChange={(event) => updateLocale("city", event.target.value)}
                placeholder={t("e.g. Phnom Penh")}
              />
            </Field>
            <Field label={t("Country")} htmlFor="profile-country">
              <input
                id="profile-country"
                className="a8s-form-input"
                value={localeForm.country}
                onChange={(event) => updateLocale("country", event.target.value)}
                placeholder={t("e.g. Cambodia")}
              />
            </Field>
            <Field label={t("Timezone")} htmlFor="profile-timezone">
              <FormSelect
                id="profile-timezone"
                value={localeForm.timezone}
                onChange={(value) => updateLocale("timezone", value)}
                options={localeOptions}
              />
            </Field>
            <Field label={t("Language")} htmlFor="profile-language">
              <FormSelect
                id="profile-language"
                value={localeForm.language}
                onChange={(value) =>
                  updateLocale("language", value as LocaleFormState["language"])
                }
                options={languageOptions}
              />
            </Field>
            <Field label={t("Date format")} htmlFor="profile-date-format">
              <FormSelect
                id="profile-date-format"
                value={localeForm.dateFormat}
                onChange={(value) => updateLocale("dateFormat", value)}
                options={dateFormatOptions}
              />
            </Field>
          </div>
          <SaveActions
            dirty={localeDirty}
            onDiscard={handleDiscardLocale}
            onSave={() => void handleSaveLocale()}
            saving={savingLocale}
          />
        </SettingsSection>

        <SettingsSection
          id="profile-connected"
          title={t("Connected accounts")}
          description={t("A8S deploys from the repositories these accounts can reach.")}
        >
          {accounts.map((account) => (
            <ConnectedAccountRow
              key={account.id}
              account={account}
              busy={activeProviderAction === account.id}
              disabled={deletingAccount}
              onAccess={(provider) => void handleProviderLink(provider, "private")}
              onAction={handleProviderAction}
            />
          ))}
        </SettingsSection>

        <SettingsSection id="profile-security" title={t("Account")}>
          <SettingsRow
            title={t("Account ID")}
            description={
              <span className="break-all font-mono text-xs">
                {userId || t("Not available")}
              </span>
            }
          />
          <SettingsRow
            title={t("Session")}
            description={t("Signing out only affects this device.")}
            control={<DashboardSignOutButton compact />}
          />
          <SettingsRow
            title={t("Deactivate account")}
            description={t("Signs you out now. You can recover the account for 30 days, then it is permanently deleted.")}
            control={
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deletingAccount || activeProviderAction !== null}
                className="a8s-btn-danger h-9 px-4 text-[13px]"
              >
                {t("Deactivate")}
              </button>
            }
          />
        </SettingsSection>
      </SettingsList>

      {avatarPreviewOpen && displayedAvatarImage ? (
        <ViewportPortal>
          <div
            className="fixed inset-0 z-[1010] grid place-items-center bg-slate-950/70 p-5"
            role="dialog"
            aria-modal="true"
            aria-label={t("Avatar preview")}
            onClick={() => setAvatarPreviewOpen(false)}
          >
            <div
              className="relative w-full max-w-[420px]"
              onClick={(event) => event.stopPropagation()}
            >
              <div
                role="img"
                aria-label={displayProfileName}
                className="aspect-square w-full rounded-2xl bg-cover bg-center"
                style={{ backgroundImage: `url(${displayedAvatarImage})` }}
              />
              <button
                type="button"
                aria-label={t("Close avatar preview")}
                onClick={() => setAvatarPreviewOpen(false)}
                className="a8s-form-close-btn absolute right-3 top-3"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </ViewportPortal>
      ) : null}

      {deleteDialogOpen ? (
        <ViewportPortal>
          <div
            className="fixed inset-0 z-[1000] grid place-items-center bg-slate-900/20 p-5 dark:bg-black/55"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-delete-dialog-title"
          >
            <div className="a8s-glass-panel grid w-full max-w-md gap-5 rounded-2xl p-6">
              <div className="grid grid-cols-1 gap-1.5">
                <h3
                  id="profile-delete-dialog-title"
                  className="m-0 text-base font-semibold text-content"
                >
                  {t(
                    requiresReauth
                      ? "Sign in again to deactivate account"
                      : "Deactivate account",
                  )}
                </h3>
                <p className="m-0 text-[13.5px] leading-relaxed text-muted">
                  {t(
                    requiresReauth
                      ? "Your Keycloak session is no longer active, so we need a fresh sign-in before this deactivation can continue."
                      : "This signs you out now, keeps the account recoverable for 30 days, and permanently deletes it after the grace period unless you recover it.",
                  )}
                </p>
              </div>

              {deleteDialogError ? (
                <p
                  role="alert"
                  className="m-0 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-700 dark:text-rose-300"
                >
                  {t(deleteDialogError)}
                </p>
              ) : null}

              <div className="flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleDeleteDialogClose}
                  disabled={deletingAccount}
                  className="a8s-btn-glass h-9 px-4 text-[13px]"
                >
                  {t("Cancel")}
                </button>
                <button
                  type="button"
                  onClick={handleDeleteDialogConfirm}
                  disabled={deletingAccount}
                  className={`${requiresReauth ? "a8s-btn-primary" : "a8s-btn-danger-solid"} h-9 px-4 text-[13px]`}
                >
                  {t(
                    requiresReauth
                      ? "Sign in again"
                      : deletingAccount
                        ? "Deactivating..."
                        : "Deactivate now",
                  )}
                </button>
              </div>
            </div>
          </div>
        </ViewportPortal>
      ) : null}
    </div>
  );
}
