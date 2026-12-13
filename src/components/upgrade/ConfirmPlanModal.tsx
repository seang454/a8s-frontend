import { X } from "lucide-react";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";

interface ConfirmPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  planName: string;
  priceStr: string;
  cpu: string;
  ram: string;
  storage: string;
}

export function ConfirmPlanModal({
  isOpen,
  onClose,
  onConfirm,
  planName,
  priceStr,
  cpu,
  ram,
  storage,
}: ConfirmPlanModalProps) {
  if (!isOpen) return null;

  const price = parseFloat(priceStr);

  return (
    <ViewportPortal>
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 backdrop-blur-[6px] p-4">
      <div className="w-full max-w-lg rounded-[26px] a8s-glass-panel p-6 sm:p-7 relative overflow-hidden">
        <FormGridBackdrop />
        <div className="relative z-10 flex justify-between items-center mb-5 pb-4 border-b border-[var(--dashboard-border-soft)]">
          <h2 className="text-lg font-bold text-content m-0">Confirm plan changes</h2>
          <button
            type="button"
            onClick={onClose}
            className="a8s-form-close-btn"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative z-10 space-y-4">
          <div className="a8s-form-section flex justify-between items-start gap-3">
            <div>
              <div className="font-bold text-content text-sm">{planName} subscription</div>
              <div className="text-xs text-muted mt-0.5">Billed monthly, starting today</div>
            </div>
            <div className="text-lg font-bold text-primary">${price.toFixed(2)}</div>
          </div>

          <div className="a8s-form-section space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-muted">Plan Specifications</div>
            <ul className="space-y-2 text-sm text-muted m-0 p-0 list-none">
              <li className="flex justify-between">
                <span>CPU Allocation</span>
                <span className="font-semibold text-content">{cpu} Cores</span>
              </li>
              <li className="flex justify-between">
                <span>Memory (RAM)</span>
                <span className="font-semibold text-content">{ram}</span>
              </li>
              <li className="flex justify-between">
                <span>Dedicated Storage</span>
                <span className="font-semibold text-content">{storage}</span>
              </li>
            </ul>
          </div>

          <div className="a8s-glass-subcard rounded-[16px] px-4 py-3 flex justify-between items-center">
            <div className="text-xs font-semibold text-muted">Payment method</div>
            <div className="text-xs font-bold tracking-wide text-content">BAKONG KHQR</div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-[var(--dashboard-border-soft)]">
            <button
              type="button"
              onClick={onClose}
              className="a8s-form-cancel-btn"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="a8s-form-submit-btn"
            >
              Pay now
            </button>
          </div>
        </div>
      </div>
    </div>
    </ViewportPortal>
  );
}
