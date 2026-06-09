import React, { useState } from "react";
import { X, HardDrive } from "lucide-react";
import { themeColors, brandColors, withThemeOpacity, withBrandOpacity } from "@/styles/colors";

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
  const normalizedMinimumStorage = Math.max(1, Math.round(minimumStorage || 100));
  const [customStorage, setCustomStorage] = useState(() => Math.max(baseStorage, normalizedMinimumStorage));

  const isPricingTestMode =
    Boolean(pricingData?.testMode) && Number(pricingData?.testPrice) > 0;
  const estimatedMonthlyCost = isPricingTestMode
    ? Number(pricingData?.testPrice || 0.01)
    : (pricingData?.premiumBase || 29) +
      Math.max(0, customStorage - normalizedMinimumStorage) *
        (pricingData?.premiumExtraStoragePerGb || 0.5);


  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div 
        className="w-full max-w-md rounded-2xl border shadow-2xl relative overflow-hidden animate-in fade-in zoom-in duration-200"
        style={{
          background: themeColors.surfaceStrong,
          borderColor: withBrandOpacity("primary", 0.3),
        }}
      >
        <div 
          className="px-6 py-5 border-b flex items-center justify-between"
          style={{ borderColor: themeColors.border }}
        >
          <div className="flex items-center gap-3">
            <div 
              className="p-2 rounded-xl text-primary"
              style={{ background: withBrandOpacity("primary", 0.14) }}
            >
              <HardDrive size={24} />
            </div>
            <h2 className="text-xl font-bold text-content">Customize Storage</h2>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-2 text-muted hover:text-content rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-muted mb-6">
            {isPricingTestMode
              ? `Test mode is active. Premium checkout will use the demo price.`
              : `Premium includes ${normalizedMinimumStorage}GB storage. Extra storage is billed at $${(pricingData?.premiumExtraStoragePerGb || 0.5).toFixed(2)}/GB per month.`}
          </p>

          <div 
            className="mb-8 p-5 rounded-xl border"
            style={{
              background: themeColors.background,
              borderColor: themeColors.borderStrong,
            }}
          >
            <div className="flex justify-between items-end mb-4">
              <label className="text-sm font-semibold text-content">
                Requested Storage
              </label>
              <div className="text-2xl font-bold text-primary">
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
            className="p-4 rounded-xl border mb-6 flex justify-between items-center"
            style={{
              background: withBrandOpacity("primary", 0.1),
              borderColor: withBrandOpacity("primary", 0.2),
            }}
          >
            <span className="text-sm font-medium text-content">Estimated Monthly Cost</span>
            <span className="text-xl font-bold text-primary">
              ${estimatedMonthlyCost.toFixed(2)}
            </span>
          </div>

          <div 
            className="flex gap-3 pt-6 border-t"
            style={{ borderColor: themeColors.border }}
          >
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-full font-medium text-content transition-colors border"
              style={{ 
                background: withThemeOpacity("surface", 0.74),
                borderColor: themeColors.border,
              }}
            >
              Cancel
            </button>
            <button 
              type="button"
              onClick={() => {
                onConfirm(customStorage);
                onClose();
              }}
              className="flex-1 py-2.5 rounded-full font-semibold text-white transition-all hover:scale-105 active:scale-95 shadow-[0_4px_14px_0_rgba(var(--primary-rgb),0.32)]"
              style={{ background: brandColors.primary }}
            >
              Confirm & Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
