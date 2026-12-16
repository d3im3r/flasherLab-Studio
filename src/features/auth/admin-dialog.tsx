"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ShieldAlert, ShieldCheck, UserCheck, UserX, X, RefreshCw, Search } from "lucide-react";
import { useLanguage } from "@/features/language";
import { authClient } from "./client";

export type AdminUserRecord = {
  id: string;
  name: string;
  email: string;
  role?: string;
  banned?: boolean;
  banReason?: string | null;
  createdAt: string | Date;
};

export function AdminPanelDialog({
  isOpen,
  onClose,
  currentUserEmail,
}: {
  isOpen: boolean;
  onClose: () => void;
  currentUserEmail: string;
}) {
  const { translate } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionUserId, setActionUserId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authClient.admin.listUsers({
        query: {
          limit: 100,
        },
      });
      if (res.data?.users) {
        setUsers(res.data.users as unknown as AdminUserRecord[]);
      } else if (res.error) {
        setError(res.error.message || "Failed to load users");
      }
    } catch {
      setError("Failed to fetch user list from server");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const el = dialogRef.current;
    if (!isOpen) {
      if (el?.open) el.close();
      return;
    }
    let cancelled = false;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (el && !el.open) {
      el.showModal();
    }
    Promise.resolve().then(() => {
      if (!cancelled) void loadUsers();
    });
    return () => {
      cancelled = true;
      document.body.style.overflow = overflow;
      if (el?.open) el.close();
    };
  }, [isOpen, loadUsers]);

  async function handleApprove(user: AdminUserRecord) {
    setActionUserId(user.id);
    setError("");
    try {
      const res = await authClient.admin.unbanUser({
        userId: user.id,
      });
      if (res.error) {
        setError(res.error.message || "Failed to approve user");
      } else {
        setUsers(prev =>
          prev.map(u => (u.id === user.id ? { ...u, banned: false, banReason: null } : u))
        );
      }
    } catch {
      setError("Failed to approve user access");
    } finally {
      setActionUserId(null);
    }
  }

  async function handleRevoke(user: AdminUserRecord) {
    if (user.email.toLowerCase() === currentUserEmail.toLowerCase()) return;
    setActionUserId(user.id);
    setError("");
    try {
      const res = await authClient.admin.banUser({
        userId: user.id,
        banReason: "Access revoked by admin",
      });
      if (res.error) {
        setError(res.error.message || "Failed to revoke user access");
      } else {
        setUsers(prev =>
          prev.map(u => (u.id === user.id ? { ...u, banned: true, banReason: "Access revoked by admin" } : u))
        );
      }
    } catch {
      setError("Failed to revoke user access");
    } finally {
      setActionUserId(null);
    }
  }

  const filteredUsers = users.filter(
    u =>
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="admin-panel-title"
      className="fixed inset-0 z-50 m-auto max-h-[92vh] w-full max-w-3xl border-0 bg-transparent p-4 text-app-text backdrop:bg-black/80 backdrop:backdrop-blur-sm"
      onCancel={e => {
        e.preventDefault();
        onClose();
      }}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {isOpen && (
        <section className="flex max-h-[85vh] w-full flex-col overflow-hidden rounded-2xl border border-app-grid bg-app-card shadow-2xl">
          {/* Header */}
          <header className="flex shrink-0 items-center justify-between border-b border-app-grid px-6 py-4 bg-app-panel">
            <div className="flex items-center gap-3">
              <div className="grid size-9 place-items-center rounded-lg border border-app-cyan/40 bg-app-cyan/10 text-app-cyan">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h2 id="admin-panel-title" className="text-base font-semibold text-app-text">
                  {translate("User management")}
                </h2>
                <p className="text-xs text-app-muted">
                  {translate("Admin panel")} · <span className="font-mono text-app-cyan">{currentUserEmail}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={loadUsers}
                title={translate("Refresh")}
                aria-label={translate("Refresh")}
                className="size-8 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg flex items-center justify-center text-app-text transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={loading ? "animate-spin text-app-cyan" : ""} size={15} />
              </button>
              <button
                type="button"
                aria-label={translate("Close admin panel")}
                onClick={onClose}
                className="size-8 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg flex items-center justify-center text-app-muted hover:text-app-text transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </header>

          {/* Search bar & Stats */}
          <div className="flex shrink-0 items-center justify-between gap-4 border-b border-app-grid bg-app-panel/40 px-6 py-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-2.5 text-app-muted" size={14} />
              <input
                type="text"
                placeholder={translate("Search users...")}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="h-8 w-full rounded-md border border-app-grid bg-app-bg pl-9 pr-3 text-xs text-app-text placeholder:text-app-muted/60 focus:border-app-cyan focus:outline-none"
              />
            </div>
            <span className="text-xs text-app-muted font-mono">
              {translate("Registered users")}: <strong className="text-app-text">{users.length}</strong>
            </span>
          </div>

          {error && (
            <div role="alert" className="mx-6 mt-4 rounded-lg border border-app-red/40 bg-app-red/10 p-3 text-xs text-app-red font-mono">
              {translate(error)}
            </div>
          )}

          {/* User List */}
          <div className="flex-1 overflow-auto p-6 space-y-2">
            {loading && !users.length ? (
              <div className="py-12 text-center text-xs text-app-muted">
                <RefreshCw className="mx-auto mb-2 animate-spin text-app-cyan" size={20} />
                {translate("Loading...")}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="py-12 text-center text-xs text-app-muted font-mono">
                {translate("No users found")}
              </div>
            ) : (
              filteredUsers.map(u => {
                const isCurrent = u.email.toLowerCase() === currentUserEmail.toLowerCase();
                const isBanned = Boolean(u.banned);
                const isAdmin = u.role === "admin";
                const isBusy = actionUserId === u.id;

                return (
                  <div
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-app-grid bg-app-panel p-3.5 transition-colors hover:border-app-cyan/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-app-text">
                          {u.name || "User"}
                        </span>
                        {isAdmin && (
                          <span className="rounded bg-app-cyan/15 px-1.5 py-0.5 text-[10px] font-medium text-app-cyan border border-app-cyan/30">
                            {translate("Administrator")}
                          </span>
                        )}
                        {isCurrent && (
                          <span className="rounded border border-app-grid px-1.5 py-0.5 text-[9px] text-app-muted">
                            {translate("You")}
                          </span>
                        )}
                        {isBanned ? (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-500 dark:text-amber-400 border border-amber-500/30">
                            <ShieldAlert size={11} />
                            {translate("Pending approval")}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                            <Check size={11} />
                            {translate("Approved")}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-app-muted font-mono">
                        <span className="truncate">{u.email}</span>
                        {u.banReason && (
                          <span className="italic text-app-muted/80">
                            ({u.banReason})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isBanned ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-medium text-emerald-400 transition cursor-pointer disabled:opacity-50"
                          onClick={() => handleApprove(u)}
                        >
                          <UserCheck size={14} />
                          {translate("Approve access")}
                        </button>
                      ) : (
                        !isCurrent && (
                          <button
                            type="button"
                            disabled={isBusy}
                            className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-app-red/40 bg-app-red/10 hover:bg-app-red/20 text-xs font-medium text-app-red transition cursor-pointer disabled:opacity-50"
                            onClick={() => handleRevoke(u)}
                          >
                            <UserX size={14} />
                            {translate("Revoke access")}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}
    </dialog>
  );
}
