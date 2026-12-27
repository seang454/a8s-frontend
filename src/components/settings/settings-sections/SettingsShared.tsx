"use client";

import { useId } from "react";
import { Settings2, Trash2 } from "lucide-react";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { Field } from "@/components/ui/settings-section";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export type AlertConfigRow = {
  id: string;
  userId: string;
  name: string;
  credential: string;
  secondaryCredential?: string;
  project: string;
};

export function createAlertId(prefix: string, index: number) {
  return `${prefix}-${index}`;
}

export function getAlertDraftStorageKey(userId: string) {
  return `a8s-alert-draft:${userId}`;
}

export function createGoogleAlertRow(
  userId: string,
  credential = "",
  index = 1,
): AlertConfigRow {
  return {
    id: createAlertId("google-alert", index),
    userId,
    name: `Gmail Alert ${index}`,
    credential,
    project: "",
  };
}

export function createTelegramAlertRow(
  userId: string,
  credential = "",
  index = 1,
): AlertConfigRow {
  return {
    id: createAlertId("telegram-alert", index),
    userId,
    name: `Telegram Alert ${index}`,
    credential,
    secondaryCredential: "",
    project: "",
  };
}

/** One alert destination: a summary line, or its fields while editing. */
export function AlertChannelRow({
  alert,
  projectOptions,
  isEditable,
  credentialLabel,
  secondaryCredentialLabel,
  onChange,
  onDelete,
  onOpenSettings,
}: {
  alert: AlertConfigRow;
  projectOptions: string[];
  isEditable: boolean;
  credentialLabel: string;
  secondaryCredentialLabel?: string;
  onChange: (patch: Partial<AlertConfigRow>) => void;
  onDelete: () => void;
  onOpenSettings: () => void;
}) {
  const { t } = useDashboardI18n();
  const id = useId();

  const triggersButton = (
    <button
      type="button"
      onClick={onOpenSettings}
      className="a8s-btn-glass h-9 px-3.5 text-[13px]"
    >
      <Settings2 size={14} />
      {t("Triggers")}
    </button>
  );

  if (!isEditable) {
    return (
      <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-(--app-border) py-3.5">
        <div className="grid min-w-0 grid-cols-1 gap-0.5">
          <span className="truncate text-[13.5px] font-medium text-content">{alert.name}</span>
          <span className="truncate text-[13px] text-muted">
            {alert.credential || t("No destination set")} · {alert.project || t("All projects")}
          </span>
        </div>
        {triggersButton}
      </li>
    );
  }

  return (
    <li className="grid gap-4 border-t border-(--app-border) py-5">
      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
        <Field label={t("Alert name")} htmlFor={`${id}-name`}>
          <input
            id={`${id}-name`}
            className="a8s-form-input"
            value={alert.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </Field>
        <Field label={t("Project")} htmlFor={`${id}-project`}>
          <SearchableSelect
            id={`${id}-project`}
            aria-label={t("Project")}
            value={alert.project}
            onChange={(value) => onChange({ project: value })}
            options={projectOptions.map((option) => ({ value: option, label: option }))}
            placeholder={projectOptions.length > 0 ? t("Choose project") : t("No project yet")}
            searchPlaceholder={t("Search project")}
            emptyMessage={t("No project found.")}
          />
        </Field>
        <Field label={t(credentialLabel)} htmlFor={`${id}-credential`}>
          <input
            id={`${id}-credential`}
            className="a8s-form-input"
            value={alert.credential}
            onChange={(event) => onChange({ credential: event.target.value })}
          />
        </Field>
        {secondaryCredentialLabel ? (
          <Field label={t(secondaryCredentialLabel)} htmlFor={`${id}-secondary`}>
            <input
              id={`${id}-secondary`}
              className="a8s-form-input"
              value={alert.secondaryCredential ?? ""}
              onChange={(event) => onChange({ secondaryCredential: event.target.value })}
            />
          </Field>
        ) : null}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {triggersButton}
        <button
          type="button"
          onClick={onDelete}
          className="a8s-btn-danger h-9 px-3.5 text-[13px]"
        >
          <Trash2 size={14} />
          {t("Remove")}
        </button>
      </div>
    </li>
  );
}
