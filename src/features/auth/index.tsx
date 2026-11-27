"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Users, LogOut, RefreshCw } from "lucide-react";
import { useLanguage } from "@/features/language";
import { signIn, signOut, signUp, useSession } from "./client";
import { AdminPanelDialog } from "./admin-dialog";
import { AuthScreen } from "./auth-screen";
import { ADMIN_EMAIL } from "./server-constants";

export { authClient, signIn, signUp, signOut, useSession } from "./client";
export { AdminPanelDialog } from "./admin-dialog";
export { AuthScreen } from "./auth-screen";
export { ADMIN_EMAIL } from "./server-constants";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role?: string;
};

export function UserSessionControl({
  user,
  onSignOut,
}: {
  user: AuthUser;
  onSignOut: () => void;
}) {
  const { translate } = useLanguage();
  const [adminOpen, setAdminOpen] = useState(false);
  const isAdmin = user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase() || user.role === "admin";

  return (
    <>
      <div className="flex items-center gap-1.5 sm:gap-2">
        {isAdmin && (
          <button
            type="button"
            className="flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-lg border border-app-cyan/40 bg-app-cyan/10 hover:bg-app-cyan/20 text-xs font-medium text-app-cyan transition shadow-sm cursor-pointer"
            aria-label={translate("Admin panel")}
            title={translate("Admin panel")}
            onClick={() => setAdminOpen(true)}
          >
            <Users size={14} className="text-app-cyan" />
            <span className="hidden md:inline">{translate("Admin panel")}</span>
          </button>
        )}

        <span
          className="text-xs text-app-muted font-medium hidden xl:inline pl-1 max-w-[140px] truncate"
          title={user.email}
        >
          {user.name || user.email}
        </span>

        <button
          type="button"
          className="flex size-8 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg items-center justify-center text-app-muted hover:text-app-red transition shadow-sm cursor-pointer"
          aria-label={translate("Sign out")}
          title={`${translate("Sign out")} (${user.email})`}
          onClick={onSignOut}
        >
          <LogOut size={14} />
        </button>
      </div>

      {isAdmin && (
        <AdminPanelDialog
          isOpen={adminOpen}
          onClose={() => setAdminOpen(false)}
          currentUserEmail={user.email}
        />
      )}
    </>
  );
}

export function ProtectedStudio({
  children,
}: {
  children: (props: { user: AuthUser; signOutUser: () => Promise<void> }) => ReactNode;
}) {
  const { translate } = useLanguage();
  const { data: session, isPending, refetch } = useSession();
  const [initialCheckDone, setInitialCheckDone] = useState(false);

  useEffect(() => {
    if (!isPending) setInitialCheckDone(true);
  }, [isPending]);

  async function handleSignOut() {
    if (session?.user) {
      await signOut();
      void refetch();
    }
  }

  if (session?.user) {
    return children({
      user: {
        id: session.user.id,
        name: session.user.name || session.user.email,
        email: session.user.email,
        role: (session.user as unknown as { role?: string }).role,
      },
      signOutUser: handleSignOut,
    });
  }

  if (!initialCheckDone && isPending) {
    return (
      <main className="grid min-h-screen place-items-center bg-app-bg text-app-cyan font-mono text-sm">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="animate-spin text-app-cyan" size={24} />
          <span>{translate("Loading flasherLab Studio…")}</span>
        </div>
      </main>
    );
  }

  return (
    <AuthScreen
      onAuthenticated={() => {
        void refetch();
      }}
    />
  );
}
