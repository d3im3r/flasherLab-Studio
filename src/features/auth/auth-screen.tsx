"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Cpu, LogIn, UserPlus, ShieldCheck } from "lucide-react";
import { LanguageToggle, useLanguage } from "@/features/language";
import { useTheme, PALETTES, type Palette } from "@/shared/hooks/use-theme";
import { Moon, Sun } from "lucide-react";
import { signIn, signUp } from "./client";
import { ADMIN_EMAIL } from "./server-constants";

export function AuthScreen({ onAuthenticated }: { onAuthenticated?: () => void }) {
  const { translate } = useLanguage();
  const { theme, toggleTheme, palette, setPalette, mounted } = useTheme();
  const isLight = mounted && theme === "light";

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [successNotice, setSuccessNotice] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccessNotice("");
    setPending(true);

    const targetEmail = email.trim();
    const isSuperAdmin = targetEmail.toLowerCase() === ADMIN_EMAIL.toLowerCase();

    try {
      if (mode === "signup") {
        const res = await signUp.email({
          name: name.trim() || targetEmail.split("@")[0] || "Developer",
          email: targetEmail,
          password,
        });

        if (res.error) {
          setError(res.error.message || translate("Could not create account. Verify your details."));
          setPending(false);
          return;
        }

        if (!isSuperAdmin) {
          setSuccessNotice(
            translate("Registration successful! Your account is pending administrator approval before you can access.")
          );
          setMode("signin");
          setPassword("");
          setPending(false);
          return;
        }
      } else {
        // Sign in attempt
        let res = await signIn.email({
          email: targetEmail,
          password,
        });

        // If it's super admin and fails because user doesn't exist yet, auto-create admin account!
        if (res.error && isSuperAdmin) {
          const autoSignup = await signUp.email({
            name: name.trim() || "Deimer Miranda",
            email: targetEmail,
            password,
          });
          if (!autoSignup.error) {
            res = await signIn.email({
              email: targetEmail,
              password,
            });
          }
        }

        if (res.error) {
          if (
            res.error.code === "BANNED_USER" ||
            res.error.message?.toLowerCase().includes("banned")
          ) {
            setError(
              translate("Your account is pending administrator approval. Please contact the administrator.")
            );
          } else {
            setError(res.error.message || translate("Invalid email or password."));
          }
          setPending(false);
          return;
        }
      }

      onAuthenticated?.();
    } catch {
      setError(translate("Authentication request failed. Check your connection."));
    } finally {
      setPending(false);
    }
  }

  async function handleGoogleSignIn() {
    setError("");
    setPending(true);
    try {
      const res = await signIn.social({
        provider: "google",
        callbackURL: "/",
      });
      if (res?.error) {
        setError(res.error.message || translate("Google sign-in is not configured on this server."));
      }
    } catch {
      setError(translate("Google sign-in is not configured on this server."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-app-bg text-app-text transition-colors duration-200">
      {/* Top Header */}
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-app-grid/60 bg-app-panel px-4 py-2 sm:px-6">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          <div className="grid size-8 shrink-0 place-items-center rounded-lg border border-app-cyan/30 bg-app-cyan/10 text-app-cyan">
            <Cpu size={18} />
          </div>
          <div className="whitespace-nowrap text-base font-semibold tracking-tight text-app-text">
            flasher<span className="text-app-cyan">Lab</span>{" "}
            <span className="font-normal text-app-muted">Studio</span>
          </div>
          <span className="hidden rounded border border-app-grid px-1.5 py-0.5 text-[9px] text-app-muted md:inline font-mono uppercase tracking-wider font-semibold">
            BETA 0.0.1
          </span>
          <div className="hidden sm:flex shrink-0 items-center gap-2 border-l border-app-grid/70 pl-3">
            <span className="hidden text-[10px] text-app-muted lg:inline">created by:</span>
            <div aria-label="d3im3r signature" className="h-8 w-24 shrink-0 flex items-center">
              <Image
                src="/brand/d3im3r/horizontal-light.svg"
                alt="d3im3r"
                width={96}
                height={32}
                unoptimized
                priority
                className="h-8 w-24 object-contain dark:hidden"
              />
              <Image
                src="/brand/d3im3r/horizontal-dark.svg"
                alt="d3im3r"
                width={96}
                height={32}
                unoptimized
                priority
                className="hidden h-8 w-24 object-contain dark:block"
              />
            </div>
          </div>
        </div>

        <nav aria-label="Preferences" className="flex items-center gap-1.5 sm:gap-2">
          <LanguageToggle />
          <select
            className="hidden sm:inline-block h-8 rounded-lg border border-app-grid bg-app-panel px-2.5 text-xs text-app-text font-mono focus:border-app-cyan focus:outline-none cursor-pointer"
            value={palette}
            onChange={(e) => setPalette(e.target.value as Palette)}
            aria-label={translate("Color theme")}
            title={translate("Color theme")}
          >
            {PALETTES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={toggleTheme}
            className="size-8 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg flex items-center justify-center text-app-text transition shadow-sm cursor-pointer"
            title={isLight ? translate("Switch to dark theme") : translate("Switch to light theme")}
            aria-label={isLight ? translate("Switch to dark theme") : translate("Switch to light theme")}
          >
            {isLight ? (
              <Moon className="w-4 h-4 text-app-primary" />
            ) : (
              <Sun className="w-4 h-4 text-app-primary" />
            )}
          </button>
        </nav>
      </header>

      {/* Main Form Center */}
      <main className="grid flex-1 place-items-center p-4 sm:p-6">
        <section
          aria-label={translate("Authentication")}
          className="w-full max-w-md rounded-2xl border border-app-grid bg-app-card p-6 shadow-2xl transition-colors duration-200"
        >
          <div className="mb-5 flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-app-cyan/40 bg-app-cyan/10 text-app-cyan">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-app-text">
                {translate("Access flasherLab Studio")}
              </h1>
              <p className="text-xs text-app-muted">
                {translate("Sign in to flash, test and manage ESP32 firmwares.")}
              </p>
            </div>
          </div>

          {/* Tab Selector */}
          <div role="tablist" aria-label={translate("Authentication mode")} className="mb-5 grid grid-cols-2 gap-2 rounded-lg bg-app-panel p-1 border border-app-grid">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              onClick={() => {
                setMode("signin");
                setError("");
                setSuccessNotice("");
              }}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
                mode === "signin"
                  ? "bg-app-card text-app-cyan shadow-sm border border-app-cyan/30"
                  : "text-app-muted hover:text-app-text"
              }`}
            >
              <LogIn size={14} />
              {translate("Sign in")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => {
                setMode("signup");
                setError("");
                setSuccessNotice("");
              }}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
                mode === "signup"
                  ? "bg-app-card text-app-cyan shadow-sm border border-app-cyan/30"
                  : "text-app-muted hover:text-app-text"
              }`}
            >
              <UserPlus size={14} />
              {translate("Create account")}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="block text-xs font-medium text-app-muted mb-1.5">
                  {translate("Full name")}
                </label>
                <input
                  type="text"
                  required
                  autoComplete="name"
                  placeholder={translate("ESP32 Developer")}
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full h-9 rounded-lg border border-app-grid bg-app-panel px-3 text-xs text-app-text focus:border-app-cyan focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-app-muted mb-1.5">
                {translate("Email")}
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="developer@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full h-9 rounded-lg border border-app-grid bg-app-panel px-3 text-xs text-app-text focus:border-app-cyan focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-app-muted mb-1.5">
                {translate("Password")}
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                placeholder={translate("Minimum 8 characters")}
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full h-9 rounded-lg border border-app-grid bg-app-panel px-3 text-xs text-app-text focus:border-app-cyan focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-app-red/40 bg-app-red/10 p-2.5 text-xs text-app-red font-mono">
                {error}
              </p>
            )}

            {successNotice && (
              <p role="status" className="rounded-lg border border-app-cyan/30 bg-app-cyan/10 p-2.5 text-xs text-app-cyan font-mono">
                {successNotice}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="w-full h-9 rounded-lg bg-app-cyan hover:bg-app-cyan/90 text-black font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              {mode === "signin" ? <LogIn size={15} /> : <UserPlus size={15} />}
              {pending
                ? translate("Authenticating…")
                : mode === "signin"
                  ? translate("Sign in")
                  : translate("Create account")}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-[11px] text-app-muted">
            <span className="h-px flex-1 bg-app-grid" />
            <span>{translate("or")}</span>
            <span className="h-px flex-1 bg-app-grid" />
          </div>

          <button
            type="button"
            disabled={pending}
            onClick={handleGoogleSignIn}
            className="w-full h-9 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg text-xs font-medium text-app-text flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
          >
            {translate("Continue with Google")}
          </button>
        </section>
      </main>
    </div>
  );
}
