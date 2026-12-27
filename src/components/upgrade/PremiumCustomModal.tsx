"use client";

import React, { useState } from "react";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";
import { X, HardDrive } from "lucide-react";
import { themeColors, brandColors, withThemeOpacity, withBrandOpacity } from "@/styles/colors";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

interface PremiumCustomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (storage: number) => void;
  baseStorage: number;
  minimumStorage: number;
  pricingData?: {
    testMode?: boolean;
    testPrice?: number;
    premiumBase?: number;
    premiumExtraStoragePerGb?: number;
  };
}

export function PremiumCustomModal({ isOpen, onClose, onConfirm, baseStorage, minimumStorage, pricingData }: PremiumCustomModalProps) {
  const { t } = useDashboardI18n();
  const normalizedMinimumStorage = Math.max(1, Math.round(minimumStorage || 100));
  const [customStorage, setCustomStorage] = useState(() => Math.max(baseStorage, normalizedMinimumStorage));

  const isPricingTestMode =
    Boolean(pricingData?.testMode) && Number(pricingData?.testPrice) > 0;
  const estimatedMonthlyCost = 
    (pricingData?.premiumBase || 29) +
    Math.max(0, customStorage - normalizedMinimumStorage) *
      (pricingData?.premiumExtraStoragePerGb || 0.5);


  if (!isOpen) return null;

  return (
    <ViewportPortal>
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 p-4">
      <div
        className="w-full max-w-md rounded-2xl a8s-glass-panel relative overflow-hidden animate-in fade-in zoom-in duration-200"
      >
        <FormGridBackdrop />
        <div
          className="relative z-10 px-6 py-5 border-b border-[var(--dashboard-border-soft)] flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="a8s-glass-elevated p-2.5 rounded-xl text-primary">
              <HardDrive size={22} />
            </div>
            <h2 className="text-lg font-semibold text-content m-0">{t("Customize Storage")}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="a8s-form-close-btn"
            aria-label={t("Close modal")}
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative z-10 p-6 space-y-5">
          <p className="text-sm text-muted m-0 leading-relaxed">
            {isPricingTestMode
              ? t("Test mode is active. Premium checkout will use the demo price.")
              : t("Premium includes {0}GB storage. Extra storage is billed at ${1}/GB per month.", [normalizedMinimumStorage, (pricingData?.premiumExtraStoragePerGb || 0.5).toFixed(2)])}
          </p>

          <div className="a8s-form-section">
            <div className="flex justify-between items-end mb-4">
              <label className="text-sm font-semibold text-content">
                {t("Requested Storage")}
              </label>
              <div className="text-2xl font-semibold text-primary">
                {customStorage} <span className="text-sm font-normal text-muted">GB</span>
              </div>
            </div>

            <input
              type="range"
              min={normalizedMinimumStorage}
              max="500"
              step="10"
              value={customStorage}
              onChange={(e) => setCustomStorage(Number(e.target.value))}
              className="w-full cursor-pointer"
              style={{ accentColor: brandColors.primary }}
            />
            <div className="flex justify-between mt-2 text-xs text-muted">
              <span>{normalizedMinimumStorage} GB</span>
              <span>500 GB</span>
            </div>
          </div>

          <div
            className="p-4 rounded-2xl border flex justify-between items-center"
            style={{
              background: withBrandOpacity("primary", 0.08),
              borderColor: withBrandOpacity("primary", 0.22),
            }}
          >
            <span className="text-sm font-semibold text-content">{t("Estimated Monthly Cost")}</span>
            <span className="text-xl font-semibold text-primary">
              ${estimatedMonthlyCost.toFixed(2)}
            </span>
          </div>

          <div
            className="flex gap-3 pt-4 border-t border-[var(--dashboard-border-soft)]"
          >
            <button
              type="button"
              onClick={onClose}
              className="a8s-form-cancel-btn flex-1"
            >
              {t("Cancel")}
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm(customStorage);
                onClose();
              }}
              className="a8s-form-submit-btn flex-1"
            >
              {t("Confirm & Continue")}
            </button>
          </div>
        </div>
      </div>
    </div>
    </ViewportPortal>
  );
}
