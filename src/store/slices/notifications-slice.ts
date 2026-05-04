import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type NotificationEntry = {
  id: string;
  title: string;
  body: string;
  tone: "alert" | "success" | "info";
  when: string;
  read: boolean;
};

type NotificationsState = {
  entries: NotificationEntry[];
  unreadCount: number;
};

const initialState: NotificationsState = {
  entries: [],
  unreadCount: 0,
};

const notificationsSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    setNotifications(state, action: PayloadAction<NotificationEntry[]>) {
      state.entries = action.payload;
      state.unreadCount = action.payload.filter(e => !e.read).length;
    },
    markAsRead(state, action: PayloadAction<string>) {
      const entry = state.entries.find(e => e.id === action.payload);
      if (entry && !entry.read) {
        entry.read = true;
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
    },
    markAllAsRead(state) {
      state.entries.forEach(e => {
        e.read = true;
      });
      state.unreadCount = 0;
    },
  },
});

export const { setNotifications, markAsRead, markAllAsRead } = notificationsSlice.actions;
export const notificationsReducer = notificationsSlice.reducer;
