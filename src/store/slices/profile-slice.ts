import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  readCachedProfileSnapshot,
  writeCachedProfileSnapshot,
} from "@/lib/profile-cache";
import {
  deleteCurrentAvatar,
  fetchCurrentProfile,
  updateCurrentProfile,
  uploadCurrentAvatar,
} from "@/lib/profile-client";
import type { AppDispatch } from "@/store";
import type {
  ProfileAvatarResponse,
  ProfileLocaleState,
  ProfilePersonalState,
  ProfileProvider,
  ProfileSnapshot,
} from "@/types/profile";

type ProfileSaveTarget = "personal" | "locale";

type ProfileState = {
  cacheUserId: string | null;
  userId: string;
  image: string | null;
  avatarPreviewImage: string | null;
  avatarVersion: string | null;
  createdAt: string | null;
  requiresReauth: boolean;
  linkedProviders: ProfileProvider[];
  savedPersonal: ProfilePersonalState;
  personal: ProfilePersonalState;
  savedLocale: ProfileLocaleState;
  locale: ProfileLocaleState;
  loadingProfile: boolean;
  hasLoadedProfile: boolean;
  loadedFromCache: boolean;
  savingPersonal: boolean;
  savingLocale: boolean;
  uploadingAvatar: boolean;
  deletingAvatar: boolean;
};

type ProfileThunkResult<TData = undefined> =
  | {
      ok: true;
      data: TData;
      message: null;
      status: number;
    }
  | {
      ok: false;
      data?: undefined;
      message: string | null;
      status: number;
    };

type ProfileThunkGetState = () => {
  profile: ProfileState;
};

const emptyPersonalState: ProfilePersonalState = {
  firstName: "",
  lastName: "",
  displayName: "",
  email: "",
  jobTitle: "",
  department: "",
  bio: "",
};

const emptyLocaleState: ProfileLocaleState = {
  city: "",
  country: "",
  timezone: "Asia/Phnom Penh",
  language: "English",
  dateFormat: "DD/MM/YYYY",
};

function clonePersonalState(
  personal: ProfilePersonalState,
): ProfilePersonalState {
  return {
    ...personal,
  };
}

function cloneLocaleState(locale: ProfileLocaleState): ProfileLocaleState {
  return {
    ...locale,
  };
}

function createEmptyProfileSnapshot(): ProfileSnapshot {
  return {
    userId: "",
    image: null,
    avatarVersion: null,
    createdAt: null,
    requiresReauth: false,
    linkedProviders: [],
    personal: clonePersonalState(emptyPersonalState),
    locale: cloneLocaleState(emptyLocaleState),
  };
}

function createInitialProfileState(): ProfileState {
  const snapshot = createEmptyProfileSnapshot();

  return {
    cacheUserId: null,
    userId: snapshot.userId,
    image: snapshot.image,
    avatarPreviewImage: null,
    avatarVersion: snapshot.avatarVersion,
    createdAt: snapshot.createdAt,
    requiresReauth: snapshot.requiresReauth,
    linkedProviders: [...snapshot.linkedProviders],
    savedPersonal: clonePersonalState(snapshot.personal),
    personal: clonePersonalState(snapshot.personal),
    savedLocale: cloneLocaleState(snapshot.locale),
    locale: cloneLocaleState(snapshot.locale),
    loadingProfile: false,
    hasLoadedProfile: false,
    loadedFromCache: false,
    savingPersonal: false,
    savingLocale: false,
    uploadingAvatar: false,
    deletingAvatar: false,
  };
}

function resolveProfileCacheUserId(
  cacheUserId: string | null | undefined,
  fallbackUserId: string,
) {
  return cacheUserId?.trim() || fallbackUserId.trim() || null;
}

function applyProfileSnapshot(
  state: ProfileState,
  snapshot: ProfileSnapshot,
  options?: {
    cacheUserId?: string | null;
    loadedFromCache?: boolean;
  },
) {
  state.cacheUserId = resolveProfileCacheUserId(
    options?.cacheUserId,
    snapshot.userId,
  );
  state.userId = snapshot.userId;
  state.image = snapshot.image;
  state.avatarVersion = snapshot.avatarVersion;
  state.createdAt = snapshot.createdAt;
  state.requiresReauth = snapshot.requiresReauth;
  state.linkedProviders = [...snapshot.linkedProviders];
  state.savedPersonal = clonePersonalState(snapshot.personal);
  state.personal = clonePersonalState(snapshot.personal);
  state.savedLocale = cloneLocaleState(snapshot.locale);
  state.locale = cloneLocaleState(snapshot.locale);
  state.hasLoadedProfile = true;
  state.loadedFromCache = options?.loadedFromCache ?? false;
}

function createProfileSnapshotFromState(state: ProfileState): ProfileSnapshot {
  return {
    userId: state.userId,
    image: state.image,
    avatarVersion: state.avatarVersion,
    createdAt: state.createdAt,
    requiresReauth: state.requiresReauth,
    linkedProviders: [...state.linkedProviders],
    personal: clonePersonalState(state.savedPersonal),
    locale: cloneLocaleState(state.savedLocale),
  };
}

function mergeFallbackSnapshotWithCurrentState(
  snapshot: ProfileSnapshot,
  state: ProfileState,
): ProfileSnapshot {
  if (!snapshot.requiresReauth) {
    return snapshot;
  }

  return {
    ...snapshot,
    image: state.image || snapshot.image,
    avatarVersion: state.avatarVersion || snapshot.avatarVersion,
    createdAt: state.createdAt || snapshot.createdAt,
    linkedProviders: [
      ...new Set([...state.linkedProviders, ...snapshot.linkedProviders]),
    ] as ProfileProvider[],
  } satisfies ProfileSnapshot;
}

async function syncFreshProfileSnapshot(
  dispatch: AppDispatch,
  getState: ProfileThunkGetState,
) {
  const result = await fetchCurrentProfile();
  const state = getState().profile;
  const resolvedCacheUserId = resolveProfileCacheUserId(
    state.cacheUserId,
    state.userId,
  );
  const cachedSnapshot = readCachedProfileSnapshot(resolvedCacheUserId);

  if (!result.ok || !result.data) {
    return null;
  }

  const snapshot =
    result.data.requiresReauth && cachedSnapshot
      ? cachedSnapshot
      : mergeFallbackSnapshotWithCurrentState(result.data, state);
  const normalizedCacheUserId = resolveProfileCacheUserId(
    resolvedCacheUserId,
    snapshot.userId || state.userId,
  );

  dispatch(
    profileLoadSucceeded({
      cacheUserId: normalizedCacheUserId,
      snapshot,
    }),
  );

  writeCachedProfileSnapshot(normalizedCacheUserId, snapshot);

  return snapshot;
}

const initialState = createInitialProfileState();

const profileSlice = createSlice({
  name: "profile",
  initialState,
  reducers: {
    profileLoadStarted(state) {
      state.loadingProfile = true;
    },
    hydrateProfileFromCache(
      state,
      action: PayloadAction<{
        cacheUserId: string;
        snapshot: ProfileSnapshot;
      }>,
    ) {
      applyProfileSnapshot(state, action.payload.snapshot, {
        cacheUserId: action.payload.cacheUserId,
        loadedFromCache: true,
      });
      state.loadingProfile = false;
    },
    profileLoadSucceeded(
      state,
      action: PayloadAction<{
        cacheUserId?: string | null;
        snapshot: ProfileSnapshot;
      }>,
    ) {
      applyProfileSnapshot(state, action.payload.snapshot, {
        cacheUserId: action.payload.cacheUserId,
      });
      state.loadingProfile = false;
    },
    profileLoadFailed(
      state,
      action: PayloadAction<{ cacheUserId?: string | null } | undefined>,
    ) {
      state.loadingProfile = false;
      state.hasLoadedProfile = true;
      state.loadedFromCache = false;
      state.cacheUserId =
        action.payload?.cacheUserId?.trim() || state.cacheUserId;
    },
    setProfileAvatarPreview(state, action: PayloadAction<string | null>) {
      state.avatarPreviewImage = action.payload;
    },
    setProfilePersonalField(
      state,
      action: PayloadAction<{
        key: keyof ProfilePersonalState;
        value: ProfilePersonalState[keyof ProfilePersonalState];
      }>,
    ) {
      state.personal[action.payload.key] = action.payload.value as never;
    },
    setProfileLocaleField(
      state,
      action: PayloadAction<{
        key: keyof ProfileLocaleState;
        value: ProfileLocaleState[keyof ProfileLocaleState];
      }>,
    ) {
      state.locale[action.payload.key] = action.payload.value as never;
    },
    discardProfilePersonalChanges(state) {
      state.personal = clonePersonalState(state.savedPersonal);
    },
    discardProfileLocaleChanges(state) {
      state.locale = cloneLocaleState(state.savedLocale);
    },
    profileSaveStarted(state, action: PayloadAction<ProfileSaveTarget>) {
      if (action.payload === "personal") {
        state.savingPersonal = true;
        return;
      }

      state.savingLocale = true;
    },
    profileSaveSucceeded(
      state,
      action: PayloadAction<{
        target: ProfileSaveTarget;
        cacheUserId?: string | null;
        snapshot: ProfileSnapshot;
      }>,
    ) {
      applyProfileSnapshot(state, action.payload.snapshot, {
        cacheUserId: action.payload.cacheUserId,
      });

      if (action.payload.target === "personal") {
        state.savingPersonal = false;
        return;
      }

      state.savingLocale = false;
    },
    profileSaveFailed(state, action: PayloadAction<ProfileSaveTarget>) {
      if (action.payload === "personal") {
        state.savingPersonal = false;
        return;
      }

      state.savingLocale = false;
    },
    profileAvatarUploadStarted(state) {
      state.uploadingAvatar = true;
    },
    profileAvatarUploadSucceeded(
      state,
      action: PayloadAction<ProfileAvatarResponse>,
    ) {
      state.uploadingAvatar = false;
      state.image = action.payload.image;
      state.avatarVersion = action.payload.avatarVersion;
    },
    profileAvatarUploadFailed(state) {
      state.uploadingAvatar = false;
      state.avatarPreviewImage = null;
    },
    profileAvatarDeleteStarted(state) {
      state.deletingAvatar = true;
    },
    profileAvatarDeleteSucceeded(state) {
      state.deletingAvatar = false;
      state.avatarPreviewImage = null;
      state.image = null;
      state.avatarVersion = null;
    },
    profileAvatarDeleteFailed(state) {
      state.deletingAvatar = false;
      state.avatarPreviewImage = null;
    },
    resetProfileState() {
      return createInitialProfileState();
    },
  },
});

export const {
  discardProfileLocaleChanges,
  discardProfilePersonalChanges,
  profileAvatarDeleteFailed,
  profileAvatarDeleteStarted,
  profileAvatarDeleteSucceeded,
  profileAvatarUploadFailed,
  profileAvatarUploadStarted,
  profileAvatarUploadSucceeded,
  profileLoadFailed,
  profileLoadStarted,
  profileLoadSucceeded,
  profileSaveFailed,
  profileSaveStarted,
  profileSaveSucceeded,
  hydrateProfileFromCache,
  resetProfileState,
  setProfileAvatarPreview,
  setProfileLocaleField,
  setProfilePersonalField,
} = profileSlice.actions;

export const profileReducer = profileSlice.reducer;

export function loadCurrentProfile(cacheUserId?: string | null) {
  return async (
    dispatch: AppDispatch,
    getState: ProfileThunkGetState,
  ): Promise<ProfileThunkResult<ProfileSnapshot>> => {
    if (getState().profile.loadingProfile) {
      return {
        ok: false,
        message: null,
        status: 409,
      };
    }

    dispatch(profileLoadStarted());

    const result = await fetchCurrentProfile();
    const state = getState().profile;
    const resolvedCacheUserId = resolveProfileCacheUserId(
      cacheUserId,
      state.userId,
    );
    const cachedSnapshot = readCachedProfileSnapshot(resolvedCacheUserId);

    if (!result.ok || !result.data) {
      if (cachedSnapshot && resolvedCacheUserId) {
        dispatch(
          hydrateProfileFromCache({
            cacheUserId: resolvedCacheUserId,
            snapshot: cachedSnapshot,
          }),
        );

        return {
          ok: true,
          data: cachedSnapshot,
          message: null,
          status: 200,
        };
      }

      dispatch(profileLoadFailed({ cacheUserId }));
      return {
        ok: false,
        message: result.message,
        status: result.status,
      };
    }

    const snapshot =
      result.data.requiresReauth && cachedSnapshot
        ? cachedSnapshot
        : mergeFallbackSnapshotWithCurrentState(result.data, state);
    const normalizedCacheUserId = resolveProfileCacheUserId(
      resolvedCacheUserId,
      snapshot.userId,
    );

    if (result.data.requiresReauth && cachedSnapshot && normalizedCacheUserId) {
      dispatch(
        hydrateProfileFromCache({
          cacheUserId: normalizedCacheUserId,
          snapshot,
        }),
      );
    } else {
      dispatch(
        profileLoadSucceeded({
          cacheUserId: normalizedCacheUserId,
          snapshot,
        }),
      );
    }

    writeCachedProfileSnapshot(normalizedCacheUserId, snapshot);

    return {
      ok: true,
      data: snapshot,
      message: null,
      status: result.status,
    };
  };
}

export function saveCurrentProfile(target: ProfileSaveTarget) {
  return async (
    dispatch: AppDispatch,
    getState: ProfileThunkGetState,
  ): Promise<ProfileThunkResult<ProfileSnapshot>> => {
    dispatch(profileSaveStarted(target));

    const { cacheUserId, personal, locale, userId } = getState().profile;
    const result = await updateCurrentProfile(personal, locale);

    if (!result.ok || !result.data) {
      dispatch(profileSaveFailed(target));
      return {
        ok: false,
        message: result.message,
        status: result.status,
      };
    }

    const resolvedCacheUserId = resolveProfileCacheUserId(cacheUserId, userId);

    dispatch(
      profileSaveSucceeded({
        cacheUserId: resolvedCacheUserId,
        target,
        snapshot: result.data,
      }),
    );

    writeCachedProfileSnapshot(resolvedCacheUserId, result.data);

    void syncFreshProfileSnapshot(dispatch, getState);

    return {
      ok: true,
      data: result.data,
      message: null,
      status: result.status,
    };
  };
}

export function uploadProfileAvatar(file: File) {
  return async (
    dispatch: AppDispatch,
    getState: ProfileThunkGetState,
  ): Promise<ProfileThunkResult<ProfileAvatarResponse>> => {
    dispatch(profileAvatarUploadStarted());

    const result = await uploadCurrentAvatar(file);

    if (!result.ok || !result.data) {
      dispatch(profileAvatarUploadFailed());
      return {
        ok: false,
        message: result.message,
        status: result.status,
      };
    }

    dispatch(profileAvatarUploadSucceeded(result.data));
    const updatedProfile = getState().profile;
    writeCachedProfileSnapshot(
      updatedProfile.cacheUserId,
      createProfileSnapshotFromState(updatedProfile),
    );

    void syncFreshProfileSnapshot(dispatch, getState);

    return {
      ok: true,
      data: result.data,
      message: null,
      status: result.status,
    };
  };
}

export function deleteProfileAvatar() {
  return async (
    dispatch: AppDispatch,
    getState: ProfileThunkGetState,
  ): Promise<ProfileThunkResult<null>> => {
    dispatch(profileAvatarDeleteStarted());

    const result = await deleteCurrentAvatar();

    if (!result.ok) {
      dispatch(profileAvatarDeleteFailed());
      return {
        ok: false,
        message: result.message,
        status: result.status,
      };
    }

    dispatch(profileAvatarDeleteSucceeded());
    const updatedProfile = getState().profile;
    writeCachedProfileSnapshot(
      updatedProfile.cacheUserId,
      createProfileSnapshotFromState(updatedProfile),
    );

    void syncFreshProfileSnapshot(dispatch, getState);

    return {
      ok: true,
      data: null,
      message: null,
      status: result.status,
    };
  };
}
