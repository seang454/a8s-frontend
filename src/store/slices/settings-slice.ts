import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type ThemeMode = "light" | "dark" | "system";
export type LocaleMode = "EN" | "KH";

interface SettingsState {
  theme: ThemeMode;
  locale: LocaleMode;
  pinnedProjectIds: string[];
  dashboardViewMode: "grid" | "list";
}

// Load initial state from localStorage if available
const getInitialState = (): SettingsState => {
  const defaultState: SettingsState = {
    theme: "dark",
    locale: "EN",
    pinnedProjectIds: [],
    dashboardViewMode: "grid",
  };

  if (typeof window === "undefined") return defaultState;

  try {
    const saved = window.localStorage.getItem("a8s-user-settings");
    return saved ? { ...defaultState, ...JSON.parse(saved) } : defaultState;
  } catch (e) {
    return defaultState;
  }
};

const settingsSlice = createSlice({
  name: "settings",
  initialState: getInitialState(),
  reducers: {
    setTheme: (state, action: PayloadAction<ThemeMode>) => {
      state.theme = action.payload;
      window.localStorage.setItem("a8s-user-settings", JSON.stringify(state));
    },
    setLocale: (state, action: PayloadAction<LocaleMode>) => {
      state.locale = action.payload;
      window.localStorage.setItem("a8s-user-settings", JSON.stringify(state));
    },
    togglePinProject: (state, action: PayloadAction<string>) => {
      const id = action.payload;
      if (state.pinnedProjectIds.includes(id)) {
        state.pinnedProjectIds = state.pinnedProjectIds.filter(pid => pid !== id);
      } else {
        state.pinnedProjectIds.push(id);
      }
      window.localStorage.setItem("a8s-user-settings", JSON.stringify(state));
    },
    setDashboardViewMode: (state, action: PayloadAction<"grid" | "list">) => {
      state.dashboardViewMode = action.payload;
      window.localStorage.setItem("a8s-user-settings", JSON.stringify(state));
    },
  },
});

export const { setTheme, setLocale, togglePinProject, setDashboardViewMode } = settingsSlice.actions;
export const settingsReducer = settingsSlice.reducer;
