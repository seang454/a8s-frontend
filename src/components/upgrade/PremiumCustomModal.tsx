import React, { useState } from "react";
import { X, HardDrive } from "lucide-react";

interface PremiumCustomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (storage: number) => void;
  baseStorage: number;
  pricingData?: {
    premiumBase?: number;
    premiumExtraStoragePerGb?: number;
  };
}

export function PremiumCustomModal({ isOpen, onClose, onConfirm, baseStorage, pricingData }: PremiumCustomModalProps) {
  const [customStorage, setCustomStorage] = useState(baseStorage);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-(--dashboard-panel) border border-(--dashboard-border-soft) shadow-2xl relative overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="px-6 py-5 border-b border-(--dashboard-border-soft) flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-(--dashboard-accent)/10 p-2 rounded-xl text-(--dashboard-accent)">
              <HardDrive size={24} />
            </div>
            <h2 className="text-xl font-bold text-(--dashboard-text)">Customize Storage</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-(--dashboard-muted) hover:text-(--dashboard-text) hover:bg-(--dashboard-panel-soft) rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-(--dashboard-muted) mb-6">
            Adjust your custom storage for the Premium plan. Extra storage is billed at ${(pricingData?.premiumExtraStoragePerGb || 0.5).toFixed(2)}/GB per month.
          </p>

          <div className="mb-8 bg-(--dashboard-background) p-5 rounded-xl border border-(--dashboard-border-soft)">
            <div className="flex justify-between items-end mb-4">
              <label className="text-sm font-semibold text-(--dashboard-text)">
                Requested Storage
              </label>
              <div className="text-2xl font-bold text-(--dashboard-accent)">
                {customStorage} <span className="text-sm font-normal text-(--dashboard-muted)">GB</span>
              </div>
            </div>
            
            <input 
              type="range" 
              min="50" max="500" step="10" 
              value={customStorage}
              onChange={(e) => setCustomStorage(Number(e.target.value))}
              className="w-full accent-(--dashboard-accent) cursor-pointer"
            />
            <div className="flex justify-between mt-2 text-xs text-(--dashboard-muted)">
              <span>50 GB</span>
              <span>500 GB</span>
            </div>
          </div>

          <div className="bg-(--dashboard-accent)/10 p-4 rounded-xl border border-(--dashboard-accent)/20 mb-6 flex justify-between items-center">
            <span className="text-sm font-medium text-(--dashboard-text)">Estimated Monthly Cost</span>
            <span className="text-xl font-bold text-(--dashboard-accent)">${((pricingData?.premiumBase || 29) + (Math.max(0, customStorage - 50) * (pricingData?.premiumExtraStoragePerGb || 0.5))).toFixed(2)}</span>
          </div>

          <div className="flex gap-3">
            <button 
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl font-medium text-(--dashboard-text) bg-(--dashboard-panel-soft) hover:bg-(--dashboard-border-soft) transition-colors"
            >
              Cancel
            </button>
            <button 
              onClick={() => {
                onConfirm(customStorage);
                onClose();
              }}
              className="flex-1 py-2.5 rounded-xl font-medium text-white bg-(--dashboard-accent) hover:bg-(--dashboard-accent)/90 transition-colors shadow-[0_4px_14px_0_rgba(var(--dashboard-accent-rgb),0.39)]"
            >
              Confirm & Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
