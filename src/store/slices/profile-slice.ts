import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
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
  userId: string;
  image: string | null;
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
    }
  | {
      ok: false;
      data?: undefined;
      message: string | null;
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

function clonePersonalState(personal: ProfilePersonalState): ProfilePersonalState {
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
    userId: snapshot.userId,
    image: snapshot.image,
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
    savingPersonal: false,
    savingLocale: false,
    uploadingAvatar: false,
    deletingAvatar: false,
  };
}

function applyProfileSnapshot(state: ProfileState, snapshot: ProfileSnapshot) {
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
}

const initialState = createInitialProfileState();

const profileSlice = createSlice({
  name: "profile",
  initialState,
  reducers: {
    profileLoadStarted(state) {
      state.loadingProfile = true;
    },
    profileLoadSucceeded(state, action: PayloadAction<ProfileSnapshot>) {
      applyProfileSnapshot(state, action.payload);
      state.loadingProfile = false;
    },
    profileLoadFailed(state) {
      state.loadingProfile = false;
      state.hasLoadedProfile = true;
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
        snapshot: ProfileSnapshot;
      }>,
    ) {
      applyProfileSnapshot(state, action.payload.snapshot);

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
    },
    profileAvatarDeleteStarted(state) {
      state.deletingAvatar = true;
    },
    profileAvatarDeleteSucceeded(state) {
      state.deletingAvatar = false;
      state.image = null;
      state.avatarVersion = null;
    },
    profileAvatarDeleteFailed(state) {
      state.deletingAvatar = false;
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
  resetProfileState,
  setProfileLocaleField,
  setProfilePersonalField,
} = profileSlice.actions;

export const profileReducer = profileSlice.reducer;

export function loadCurrentProfile() {
  return async (
    dispatch: AppDispatch,
    getState: ProfileThunkGetState,
  ): Promise<ProfileThunkResult<ProfileSnapshot>> => {
    if (getState().profile.loadingProfile) {
      return {
        ok: false,
        message: null,
      };
    }

    dispatch(profileLoadStarted());

    const result = await fetchCurrentProfile();

    if (!result.ok || !result.data) {
      dispatch(profileLoadFailed());
      return {
        ok: false,
        message: result.message,
      };
    }

    dispatch(profileLoadSucceeded(result.data));

    return {
      ok: true,
      data: result.data,
      message: null,
    };
  };
}

export function saveCurrentProfile(target: ProfileSaveTarget) {
  return async (
    dispatch: AppDispatch,
    getState: ProfileThunkGetState,
  ): Promise<ProfileThunkResult<ProfileSnapshot>> => {
    dispatch(profileSaveStarted(target));

    const { personal, locale } = getState().profile;
    const result = await updateCurrentProfile(personal, locale);

    if (!result.ok || !result.data) {
      dispatch(profileSaveFailed(target));
      return {
        ok: false,
        message: result.message,
      };
    }

    dispatch(
      profileSaveSucceeded({
        target,
        snapshot: result.data,
      }),
    );

    return {
      ok: true,
      data: result.data,
      message: null,
    };
  };
}

export function uploadProfileAvatar(file: File) {
  return async (
    dispatch: AppDispatch,
  ): Promise<ProfileThunkResult<ProfileAvatarResponse>> => {
    dispatch(profileAvatarUploadStarted());

    const result = await uploadCurrentAvatar(file);

    if (!result.ok || !result.data) {
      dispatch(profileAvatarUploadFailed());
      return {
        ok: false,
        message: result.message,
      };
    }

    dispatch(profileAvatarUploadSucceeded(result.data));

    return {
      ok: true,
      data: result.data,
      message: null,
    };
  };
}

export function deleteProfileAvatar() {
  return async (dispatch: AppDispatch): Promise<ProfileThunkResult<null>> => {
    dispatch(profileAvatarDeleteStarted());

    const result = await deleteCurrentAvatar();

    if (!result.ok) {
      dispatch(profileAvatarDeleteFailed());
      return {
        ok: false,
        message: result.message,
      };
    }

    dispatch(profileAvatarDeleteSucceeded());

    return {
      ok: true,
      data: null,
      message: null,
    };
  };
}
