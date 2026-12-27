"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, MailPlus, RefreshCw, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

type SwitcherWorkspace = {
  id: string;
  name: string;
  namespace: string;
  planTier: string;
  role: "OWNER" | "DEVELOPER" | "VIEWER" | string;
  isPersonal: boolean;
};

type WorkspaceMember = {
  id: string;
  workspaceId: string;
  userUuid: string;
  username: string;
  email: string;
  role: string;
  joinedAt?: string | null;
};

type WorkspaceInvitation = {
  id: string;
  workspaceId: string;
  invitedEmail: string;
  role: string;
  status: string;
  inviteUrl: string;
  createdAt: string;
  expiresAt: string;
};

type IncomingInvitation = {
  id: string;
  workspaceId: string;
  workspaceName: string;
  invitedEmail: string;
  role: string;
  token: string;
  inviteUrl: string;
  createdAt: string;
  expiresAt: string;
};

export default function TeamPage() {
  const { t } = useDashboardI18n();
  const [workspaces, setWorkspaces] = useState<SwitcherWorkspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>("");
  const [callerRole, setCallerRole] = useState<string>("OWNER");
  const [maxTeamMembers, setMaxTeamMembers] = useState<number>(1);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invitations, setInvitations] = useState<WorkspaceInvitation[]>([]);
  const [incomingInvites, setIncomingInvites] = useState<IncomingInvitation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>("");

  // Invite form state
  const [inviteEmail, setInviteEmail] = useState<string>("");
  const [inviteRole, setInviteRole] = useState<"DEVELOPER" | "VIEWER">("DEVELOPER");
  const [inviting, setInviting] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const hasLoadedRef = useRef(false);

  const loadWorkspaces = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setLoading(true);
    }
    setLoadError("");
    try {
      // Ensure user has at least their default personal workspace
      const bootRes = await fetch("/api/workspaces/bootstrap", { cache: "no-store" }).catch(() => null);
      if (bootRes && !bootRes.ok && bootRes.status >= 500) {
        setLoadError(`Workspace service returned HTTP ${bootRes.status} on /bootstrap. Make sure WorkspaceCommandMainApplication is restarted.`);
      }

      // Auto-accept any invite token saved before the user signed in
      if (typeof window !== "undefined") {
        const pendingToken = window.localStorage.getItem("a8s_pending_invite_token");
        if (pendingToken) {
          window.localStorage.removeItem("a8s_pending_invite_token");
          const acceptRes = await fetch(
            `/api/workspaces/invitations/${encodeURIComponent(pendingToken)}/accept`,
            { method: "POST" }
          ).catch(() => null);
          if (acceptRes?.ok) {
            const accepted = await acceptRes.json().catch(() => ({}));
            if (accepted.workspaceId) {
              window.localStorage.setItem("a8s_active_workspace_id", accepted.workspaceId);
            }
            toast.success(translateNow("Joined {0}!", [accepted.workspaceName || "team workspace"]));
          }
        }
      }

      const [res, incomingRes] = await Promise.all([
        fetch("/api/workspaces/me", { cache: "no-store" }),
        fetch("/api/workspaces/invitations/mine", { cache: "no-store" }).catch(() => null),
      ]);

      if (incomingRes?.ok) {
        const incoming = (await incomingRes.json().catch(() => [])) as IncomingInvitation[];
        setIncomingInvites(Array.isArray(incoming) ? incoming : []);
      }

      if (res.ok) {
        const list = (await res.json()) as SwitcherWorkspace[];
        setWorkspaces(Array.isArray(list) ? list : []);
        const saved = typeof window !== "undefined" ? window.localStorage.getItem("a8s_active_workspace_id") : null;
        const preferred = list.find((w) => w.id === saved) ?? list[0];
        if (preferred) {
          setActiveWorkspaceId(preferred.id);
        }
      } else {
        const errBody = await res.json().catch(() => ({}));
        setLoadError(
          errBody.message ||
            `Could not load workspaces (HTTP ${res.status}). Make sure WorkspaceCommandMainApplication is restarted.`
        );
      }
    } finally {
      hasLoadedRef.current = true;
      setLoading(false);
    }
  }, []);

  const loadTeamDetails = useCallback(async (wsId: string) => {
    if (!wsId) return;
    const membersRes = await fetch(`/api/workspaces/${encodeURIComponent(wsId)}/members`, { cache: "no-store" });
    if (membersRes.ok) {
      const data = await membersRes.json();
      setCallerRole(data.callerRole || "VIEWER");
      setMaxTeamMembers(typeof data.maxTeamMembers === "number" ? data.maxTeamMembers : 1);
      setMembers(Array.isArray(data.members) ? data.members : []);

      if (data.callerRole === "OWNER") {
        const invRes = await fetch(`/api/workspaces/${encodeURIComponent(wsId)}/invitations`, { cache: "no-store" });
        if (invRes.ok) {
          const invData = await invRes.json();
          setInvitations(Array.isArray(invData) ? invData : []);
        }
      } else {
        setInvitations([]);
      }
    }
  }, []);

  useEffect(() => {
    void loadWorkspaces();
  }, [loadWorkspaces]);

  useEffect(() => {
    if (activeWorkspaceId) {
      if (typeof window !== "undefined") {
        window.localStorage.setItem("a8s_active_workspace_id", activeWorkspaceId);
      }
      void loadTeamDetails(activeWorkspaceId);
    }
  }, [activeWorkspaceId, loadTeamDetails]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !inviteEmail.trim()) return;
    setInviting(true);
    try {
      const res = await fetch(`/api/workspaces/${encodeURIComponent(activeWorkspaceId)}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || translateNow("Failed to invite (HTTP {0})", [res.status]));
        return;
      }
      if (data.emailSent) {
        toast.success(translateNow("Invitation email sent to {0}! You can also copy the link below.", [inviteEmail.trim()]));
      } else {
        toast.success(translateNow("Invitation link created for {0}! Copy and share the link below.", [inviteEmail.trim()]));
      }
      setInviteEmail("");
      void loadTeamDetails(activeWorkspaceId);
    } finally {
      setInviting(false);
    }
  };

  const handleRoleChange = async (userUuid: string, role: string) => {
    const res = await fetch(
      `/api/workspaces/${encodeURIComponent(activeWorkspaceId)}/members/${encodeURIComponent(userUuid)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      }
    );
    if (res.ok) {
      toast.success(translateNow("Updated member role to {0}.", [role]));
      void loadTeamDetails(activeWorkspaceId);
    } else {
      toast.error(translateNow("Failed to update role."));
    }
  };

  const handleRemoveMember = async (userUuid: string, username: string) => {
    if (!window.confirm(translateNow(`Remove ${username} from this workspace?`))) return;
    const res = await fetch(
      `/api/workspaces/${encodeURIComponent(activeWorkspaceId)}/members/${encodeURIComponent(userUuid)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      toast.success(translateNow("{0} removed from workspace.", [username]));
      void loadTeamDetails(activeWorkspaceId);
    } else {
      toast.error(translateNow("Failed to remove member."));
    }
  };

  const handleLeaveWorkspace = async () => {
    if (!window.confirm(translateNow("Leave this shared workspace?"))) return;
    const res = await fetch(`/api/workspaces/${encodeURIComponent(activeWorkspaceId)}/members/me`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success(translateNow("You left the workspace."));
      void loadWorkspaces();
    } else {
      toast.error(translateNow("Could not leave workspace."));
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    const res = await fetch(
      `/api/workspaces/${encodeURIComponent(activeWorkspaceId)}/invitations/${encodeURIComponent(inviteId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      toast.success(translateNow("Invitation revoked."));
      void loadTeamDetails(activeWorkspaceId);
    }
  };

  const handleCopyInvite = async (id: string, url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success(translateNow("Invite link copied!"));
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAcceptIncoming = async (inv: IncomingInvitation) => {
    const res = await fetch(`/api/workspaces/invitations/${encodeURIComponent(inv.token)}/accept`, {
      method: "POST",
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      if (data.workspaceId && typeof window !== "undefined") {
        window.localStorage.setItem("a8s_active_workspace_id", data.workspaceId);
      }
      toast.success(translateNow("Joined {0}!", [inv.workspaceName]));
      void loadWorkspaces();
    } else {
      toast.error(data.message || translateNow("Could not accept invitation."));
    }
  };

  const handleDeclineIncoming = async (inv: IncomingInvitation) => {
    const res = await fetch(`/api/workspaces/invitations/${encodeURIComponent(inv.token)}/decline`, {
      method: "POST",
    });
    if (res.ok) {
      toast.success(translateNow("Declined invitation to {0}.", [inv.workspaceName]));
      setIncomingInvites((prev) => prev.filter((item) => item.id !== inv.id));
    } else {
      toast.error(translateNow("Could not decline invitation."));
    }
  };

  const activeWs = workspaces.find((w) => w.id === activeWorkspaceId);
  const isOwner = callerRole === "OWNER";

  const roleOptions = [
    { value: "DEVELOPER", label: t("Developer") },
    { value: "VIEWER", label: t("Viewer") },
  ];
  const roleLabel = (role: string) =>
    role === "OWNER"
      ? t("Owner")
      : (roleOptions.find((option) => option.value === role)?.label ?? role);
  const memberLimit = maxTeamMembers < 0 ? t("Unlimited") : maxTeamMembers;

  return (
    <div className="grid w-full grid-cols-1 gap-6">
      <PageHeader
        title={t("Workspace & Team Members")}
        description={t("Switch between your Personal and shared Team Workspaces, manage roles, and invite collaborators.")}
        actions={
          <>
            {!isOwner && activeWs ? (
              <button
                type="button"
                onClick={() => void handleLeaveWorkspace()}
                className="a8s-btn-danger h-9 px-4 text-[13px]"
              >
                {t("Leave Workspace")}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => void loadTeamDetails(activeWorkspaceId)}
              className="a8s-btn-glass size-9 p-0"
              aria-label={t("Refresh workspace members")}
              title={t("Refresh workspace members")}
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            </button>
            {workspaces.length > 0 ? (
              <div className="w-60">
                <SearchableSelect
                  aria-label={t("Active Workspace")}
                  value={activeWorkspaceId}
                  placeholder={t("Select workspace...")}
                  searchPlaceholder={t("Search workspaces...")}
                  onChange={(val) => setActiveWorkspaceId(val)}
                  options={workspaces.map((ws) => ({
                    value: ws.id,
                    label: `${ws.name} (${roleLabel(ws.role)} · ${ws.planTier})`,
                  }))}
                />
              </div>
            ) : null}
          </>
        }
      />

      {incomingInvites.length > 0 ? (
        <section className="a8s-glass-card rounded-2xl px-5 sm:px-6">
          {incomingInvites.map((inv) => (
            <div
              key={inv.id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-(--app-border) py-4 last:border-b-0"
            >
              <div className="flex min-w-0 items-center gap-3">
                <MailPlus size={18} strokeWidth={1.75} className="shrink-0 text-primary" />
                <p className="m-0 text-[13.5px] text-soft">
                  {t("You've been invited to join")}{" "}
                  <span className="font-semibold text-content">{inv.workspaceName}</span>
                  {" · "}
                  {roleLabel(inv.role)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleDeclineIncoming(inv)}
                  className="a8s-btn-glass h-9 px-4 text-[13px]"
                >
                  {t("Decline")}
                </button>
                <button
                  type="button"
                  onClick={() => void handleAcceptIncoming(inv)}
                  className="a8s-btn-primary h-9 px-4 text-[13px]"
                >
                  {t("Accept")}
                </button>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {loading ? (
        <div role="status" aria-label={t("Loading members")} className="a8s-glass-card grid gap-5 rounded-2xl p-6">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center gap-3.5">
              <Skeleton className="size-9 rounded-full" />
              <div className="grid flex-1 gap-2">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-3 w-52" />
              </div>
              <Skeleton className="h-8 w-28 rounded-full" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <EmptyState
          framed
          tone="danger"
          icon={AlertTriangle}
          title={t("Could not load your workspaces")}
          description={t(loadError)}
          action={
            <button
              type="button"
              onClick={() => void loadWorkspaces()}
              className="a8s-btn-glass h-9 px-4 text-[13px]"
            >
              {t("Try again")}
            </button>
          }
        />
      ) : !activeWs ? (
        <EmptyState
          framed
          icon={Users}
          title={t("No workspace yet")}
          description={t("Your personal workspace is created with your account. Reload in a moment, or accept an invitation to join a team.")}
          action={
            <button
              type="button"
              onClick={() => void loadWorkspaces()}
              className="a8s-btn-glass h-9 px-4 text-[13px]"
            >
              {t("Reload")}
            </button>
          }
        />
      ) : (
        <section className="a8s-glass-card overflow-hidden rounded-2xl">
          <div className="grid gap-4 border-b border-(--app-border) px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h3 className="m-0 text-[15px] font-semibold text-content">{activeWs.name}</h3>
              <span className="text-[13px] tabular-nums text-muted">
                {t("{0} of {1} members", [members.length, memberLimit])} · {activeWs.planTier}
              </span>
            </div>
            {isOwner ? (
              <form onSubmit={handleInvite} className="flex flex-wrap items-center gap-2.5">
                <input
                  type="email"
                  required
                  aria-label={t("Email address")}
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="teammate@example.com"
                  className="a8s-form-input min-w-0 flex-[1_1_240px]"
                />
                <div className="w-full sm:w-64">
                  <SearchableSelect
                    aria-label={t("Invite Role")}
                    value={inviteRole}
                    searchable={false}
                    onChange={(val) => setInviteRole(val as "DEVELOPER" | "VIEWER")}
                    options={[
                      { value: "DEVELOPER", label: t("Developer: deploy and manage") },
                      { value: "VIEWER", label: t("Viewer: read only") },
                    ]}
                  />
                </div>
                <button
                  type="submit"
                  disabled={inviting}
                  className="a8s-btn-primary h-9 w-full px-5 text-[13px] sm:w-auto"
                >
                  {inviting ? t("Sending...") : t("Send Invite")}
                </button>
              </form>
            ) : null}
          </div>

          {members.length === 0 && invitations.length === 0 ? (
            <EmptyState
              compact
              icon={Users}
              title={t("No members to show")}
              description={isOwner ? t("Invite a teammate by email to start working together.") : undefined}
            />
          ) : (
            <ul className="m-0 list-none p-0 px-5 sm:px-6">
              {members.map((m) => (
                <li
                  key={m.userUuid}
                  className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-(--app-border) py-3.5 last:border-b-0"
                >
                  <PersonCell name={m.username || m.userUuid} detail={m.email || m.userUuid} />
                  <div className="flex items-center gap-2">
                    {isOwner && m.role !== "OWNER" ? (
                      <>
                        <div className="w-36">
                          <SearchableSelect
                            aria-label={t("Role for {0}", [m.username || m.userUuid])}
                            value={m.role}
                            size="sm"
                            searchable={false}
                            onChange={(val) => void handleRoleChange(m.userUuid, val)}
                            options={roleOptions}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleRemoveMember(m.userUuid, m.username)}
                          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted transition-colors hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300"
                          aria-label={t("Remove member")}
                          title={t("Remove member")}
                        >
                          <Trash2 size={15} />
                        </button>
                      </>
                    ) : (
                      <span className="pr-3 text-[13px] font-medium text-soft">{roleLabel(m.role)}</span>
                    )}
                  </div>
                </li>
              ))}
              {isOwner
                ? invitations.map((inv) => (
                    <li
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-(--app-border) py-3.5 last:border-b-0"
                    >
                      <PersonCell
                        pending
                        name={inv.invitedEmail}
                        detail={`${roleLabel(inv.role)} · ${
                          inv.status === "PENDING" ? t("Invitation pending") : t(inv.status)
                        }`}
                      />
                      {inv.status === "PENDING" ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleCopyInvite(inv.id, inv.inviteUrl)}
                            className="a8s-btn-glass h-9 px-3.5 text-[13px]"
                          >
                            {copiedId === inv.id ? <Check size={14} /> : <Copy size={14} />}
                            {copiedId === inv.id ? t("Copied") : t("Copy Link")}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRevokeInvite(inv.id)}
                            className="a8s-btn-danger h-9 px-3.5 text-[13px]"
                          >
                            {t("Revoke")}
                          </button>
                        </div>
                      ) : null}
                    </li>
                  ))
                : null}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function PersonCell({
  name,
  detail,
  pending = false,
}: {
  name: string;
  detail: string;
  pending?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3.5">
      <span
        aria-hidden="true"
        className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold uppercase ${
          pending
            ? "border border-dashed border-(--app-border-strong) text-muted"
            : "bg-(--app-surface-strong) text-soft"
        }`}
      >
        {name.slice(0, 1)}
      </span>
      <div className="grid min-w-0 grid-cols-1 gap-0.5">
        <span className="truncate text-[13.5px] font-medium text-content">{name}</span>
        <span className="truncate text-[13px] text-muted">{detail}</span>
      </div>
    </div>
  );
}
