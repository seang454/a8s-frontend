"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, LogOut, MailPlus, RefreshCw, Shield, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";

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
            toast.success(`Joined ${accepted.workspaceName || "team workspace"}!`);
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
        toast.error(data.message || `Failed to invite (HTTP ${res.status})`);
        return;
      }
      if (data.emailSent) {
        toast.success(`Invitation email sent to ${inviteEmail.trim()}! You can also copy the link below.`);
      } else {
        toast.success(`Invitation link created for ${inviteEmail.trim()}! Copy and share the link below.`);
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
      toast.success(`Updated member role to ${role}.`);
      void loadTeamDetails(activeWorkspaceId);
    } else {
      toast.error("Failed to update role.");
    }
  };

  const handleRemoveMember = async (userUuid: string, username: string) => {
    if (!window.confirm(`Remove ${username} from this workspace?`)) return;
    const res = await fetch(
      `/api/workspaces/${encodeURIComponent(activeWorkspaceId)}/members/${encodeURIComponent(userUuid)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      toast.success(`${username} removed from workspace.`);
      void loadTeamDetails(activeWorkspaceId);
    } else {
      toast.error("Failed to remove member.");
    }
  };

  const handleLeaveWorkspace = async () => {
    if (!window.confirm("Leave this shared workspace?")) return;
    const res = await fetch(`/api/workspaces/${encodeURIComponent(activeWorkspaceId)}/members/me`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("You left the workspace.");
      void loadWorkspaces();
    } else {
      toast.error("Could not leave workspace.");
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    const res = await fetch(
      `/api/workspaces/${encodeURIComponent(activeWorkspaceId)}/invitations/${encodeURIComponent(inviteId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      toast.success("Invitation revoked.");
      void loadTeamDetails(activeWorkspaceId);
    }
  };

  const handleCopyInvite = async (id: string, url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success("Invite link copied!");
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
      toast.success(`Joined ${inv.workspaceName}!`);
      void loadWorkspaces();
    } else {
      toast.error(data.message || "Could not accept invitation.");
    }
  };

  const handleDeclineIncoming = async (inv: IncomingInvitation) => {
    const res = await fetch(`/api/workspaces/invitations/${encodeURIComponent(inv.token)}/decline`, {
      method: "POST",
    });
    if (res.ok) {
      toast.success(`Declined invitation to ${inv.workspaceName}.`);
      setIncomingInvites((prev) => prev.filter((item) => item.id !== inv.id));
    } else {
      toast.error("Could not decline invitation.");
    }
  };

  const activeWs = workspaces.find((w) => w.id === activeWorkspaceId);
  const isOwner = callerRole === "OWNER";

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6 space-y-6">
      {/* Header & Workspace Switcher */}
      <div className="a8s-glass-card rounded-[24px] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-content flex items-center gap-2.5 m-0">
            <span className="a8s-glass-elevated w-9 h-9 rounded-[12px] inline-flex items-center justify-center text-primary">
              <Users className="h-4.5 w-4.5" />
            </span>
            Workspace &amp; Team Members
          </h1>
          <p className="text-sm text-muted mt-1.5 mb-0">
            Switch between your Personal and shared Team Workspaces, manage roles, and invite collaborators.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="min-w-[230px]">
            <SearchableSelect
              aria-label="Active Workspace"
              value={activeWorkspaceId}
              placeholder="Select workspace..."
              searchPlaceholder="Search workspaces..."
              onChange={(val) => setActiveWorkspaceId(val)}
              options={workspaces.map((ws) => ({
                value: ws.id,
                label: `${ws.name} (${ws.role} · ${ws.planTier})`,
              }))}
            />
          </div>
          <button
            type="button"
            onClick={() => void loadTeamDetails(activeWorkspaceId)}
            className="a8s-btn-glass h-[42px] px-3.5 text-sm"
            title="Refresh workspace members"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          {!isOwner && activeWs && (
            <button
              type="button"
              onClick={() => void handleLeaveWorkspace()}
              className="inline-flex items-center gap-1.5 h-[42px] rounded-[12px] border border-red-500/30 bg-red-500/10 px-3.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/20 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Leave Workspace
            </button>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {loadError && (
        <div className="a8s-glass-card rounded-[20px] border-red-500/35 bg-red-500/10 px-5 py-4 text-sm text-red-700 dark:text-red-200">
          {loadError}
        </div>
      )}

      {/* In-App Pending Invitations Banner for the current user */}
      {incomingInvites.length > 0 && (
        <div className="a8s-glass-card rounded-[24px] p-5 sm:p-6 space-y-3" style={{ borderColor: "rgb(var(--primary-rgb) / 0.28)" }}>
          <h2 className="text-sm font-bold text-primary flex items-center gap-2 m-0">
            <MailPlus className="h-4 w-4" />
            Pending Workspace Invitations ({incomingInvites.length})
          </h2>
          <div className="divide-y divide-[var(--app-border)]">
            {incomingInvites.map((inv) => (
              <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <div className="text-sm font-semibold text-content">
                    You&apos;ve been invited to join <span className="text-primary">{inv.workspaceName}</span>
                  </div>
                  <div className="text-xs text-muted mt-0.5">Role: {inv.role}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleAcceptIncoming(inv)}
                    className="a8s-btn-primary px-3.5 py-1.5 text-xs"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeclineIncoming(inv)}
                    className="a8s-btn-glass px-3.5 py-1.5 text-xs"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Invite Form (OWNER only) */}
      {isOwner && activeWs && (
        <form
          onSubmit={handleInvite}
          className="relative overflow-hidden a8s-glass-card rounded-[24px] p-5 sm:p-6 space-y-4"
        >
          <FormGridBackdrop />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-content flex items-center gap-2 m-0">
              <MailPlus className="h-4 w-4 text-primary" />
              Invite Teammate to {activeWs.name}
            </h2>
            <span className="a8s-glass-tray rounded-full px-3 py-1 text-xs font-medium text-muted">
              Quota: <strong className="text-content">{members.length}</strong> / {maxTeamMembers < 0 ? "Unlimited" : maxTeamMembers} members ({activeWs.planTier})
            </span>
          </div>
          <div className="relative z-10 flex flex-wrap items-center gap-3">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teammate@example.com"
              className="a8s-form-input flex-1 min-w-[220px]"
            />
            <div className="min-w-[230px]">
              <SearchableSelect
                aria-label="Invite Role"
                value={inviteRole}
                onChange={(val) => setInviteRole(val as "DEVELOPER" | "VIEWER")}
                options={[
                  { value: "DEVELOPER", label: "DEVELOPER (Deploy & Manage)" },
                  { value: "VIEWER", label: "VIEWER (Read-Only)" },
                ]}
              />
            </div>
            <button
              type="submit"
              disabled={inviting}
              className="a8s-form-submit-btn h-[42px]"
            >
              {inviting ? "Sending..." : "Send Invite"}
            </button>
          </div>
        </form>
      )}

      {/* Active Members List */}
      <div className="a8s-glass-card rounded-[24px] p-5 sm:p-6 space-y-3">
        <h2 className="text-sm font-bold text-content flex items-center gap-2 m-0">
          <Shield className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          Members ({members.length})
        </h2>
        <div className="divide-y divide-[var(--app-border)]">
          {members.map((m) => (
            <div key={m.userUuid} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div>
                <div className="text-sm font-semibold text-content">{m.username || m.userUuid}</div>
                <div className="text-xs text-muted mt-0.5">{m.email || m.userUuid}</div>
              </div>
              <div className="flex items-center gap-2">
                {isOwner && m.role !== "OWNER" ? (
                  <>
                    <div className="min-w-[136px]">
                      <SearchableSelect
                        aria-label={`Role for ${m.username || m.userUuid}`}
                        value={m.role}
                        size="sm"
                        searchable={false}
                        onChange={(val) => void handleRoleChange(m.userUuid, val)}
                        options={[
                          { value: "DEVELOPER", label: "DEVELOPER" },
                          { value: "VIEWER", label: "VIEWER" },
                        ]}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRemoveMember(m.userUuid, m.username)}
                      className="rounded-[10px] border border-red-500/30 bg-red-500/10 p-2 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition cursor-pointer"
                      title="Remove member"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <span className="a8s-glass-elevated rounded-full px-3 py-1 text-xs font-semibold text-content">
                    {m.role}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pending Invitations (OWNER only) */}
      {isOwner && invitations.length > 0 && (
        <div className="a8s-glass-card rounded-[24px] p-5 sm:p-6 space-y-3">
          <h2 className="text-sm font-bold text-content m-0">Invitations ({invitations.length})</h2>
          <div className="divide-y divide-[var(--app-border)]">
            {invitations.map((inv) => (
              <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div>
                  <div className="text-sm font-semibold text-content">{inv.invitedEmail}</div>
                  <div className="text-xs text-muted mt-0.5">
                    Role: {inv.role} · Status: {inv.status}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {inv.status === "PENDING" && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleCopyInvite(inv.id, inv.inviteUrl)}
                        className="a8s-btn-glass px-3 py-1.5 text-xs"
                      >
                        {copiedId === inv.id ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedId === inv.id ? "Copied" : "Copy Link"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRevokeInvite(inv.id)}
                        className="rounded-[10px] border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/20 transition cursor-pointer"
                      >
                        Revoke
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
