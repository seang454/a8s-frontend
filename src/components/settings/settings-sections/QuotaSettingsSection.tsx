"use client";

import { useState } from "react";
import { Server } from "lucide-react";
import { SettingSection } from "@/components/settings/settings-sections/SettingsShared";
import { RequestQuotaIncreaseModal } from "@/components/settings/RequestQuotaIncreaseModal";

export function QuotaSettingsSection() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <SettingSection
        title="Resource Quota"
        description="Manage your workspace resource limits. If you need to deploy more databases or services, you can request a quota increase from the cluster administrators."
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel-soft) p-4">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-(--dashboard-panel) text-(--dashboard-muted)">
                <Server size={18} />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-(--dashboard-text)">
                  Cluster Resources
                </h4>
                <p className="text-xs text-(--dashboard-muted)">
                  CPU, Memory, and Persistent Storage Limits
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex h-9 items-center justify-center rounded-full bg-(--dashboard-accent) px-5 text-sm font-bold text-white shadow-[0_4px_14px_0_rgba(var(--dashboard-accent-rgb),0.39)] transition-all hover:scale-105 active:scale-95"
            >
              Request Increase
            </button>
          </div>
        </div>
      </SettingSection>

      <RequestQuotaIncreaseModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
