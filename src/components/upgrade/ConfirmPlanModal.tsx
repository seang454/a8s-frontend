import { X } from "lucide-react";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-(--dashboard-panel) p-8 shadow-2xl relative border border-(--dashboard-border-soft)">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-(--dashboard-text)">Confirm plan changes</h2>
          <button 
            onClick={onClose}
            className="p-1 rounded-md hover:bg-(--dashboard-panel-soft) text-(--dashboard-muted) hover:text-(--dashboard-text) transition-colors border border-(--dashboard-border-soft)"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6">
          <div className="flex justify-between items-start">
            <div>
              <div className="font-semibold text-(--dashboard-text)">{planName} subscription</div>
              <div className="text-base text-(--dashboard-muted)">Billed monthly, starting today</div>
            </div>
            <div className="font-semibold text-(--dashboard-text)">${price.toFixed(2)}</div>
          </div>

          <div className="border-t border-(--dashboard-border-soft) pt-4">
            <div className="font-medium text-(--dashboard-text) mb-3">Plan Specifications</div>
            <ul className="space-y-2 text-base text-(--dashboard-muted)">
              <li className="flex justify-between">
                <span>CPU Allocation</span>
                <span className="font-medium text-(--dashboard-text)">{cpu} Cores</span>
              </li>
              <li className="flex justify-between">
                <span>Memory (RAM)</span>
                <span className="font-medium text-(--dashboard-text)">{ram}</span>
              </li>
              <li className="flex justify-between">
                <span>Dedicated Storage</span>
                <span className="font-medium text-(--dashboard-text)">{storage}</span>
              </li>
            </ul>
          </div>

          <div className="border-t border-(--dashboard-border-soft) pt-4 flex justify-between items-center">
            <div className="font-medium text-(--dashboard-text)">Payment method</div>
            <div className="text-base font-semibold tracking-wide text-(--dashboard-muted-strong)">BAKONG KHQR</div>
          </div>

          <div className="flex justify-end gap-3 mt-8">
            <button
              onClick={onClose}
              className="px-6 py-2.5 rounded-full border border-(--dashboard-border) text-(--dashboard-text) hover:bg-(--dashboard-panel-soft) font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="px-6 py-2.5 rounded-full bg-(--dashboard-accent) text-white font-semibold shadow-[0_4px_14px_0_rgba(var(--dashboard-accent-rgb),0.39)] hover:scale-105 active:scale-95 transition-all"
            >
              Pay now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
