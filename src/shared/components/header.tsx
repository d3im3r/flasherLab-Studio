"use client";

import Image from "next/image";
import { useState } from "react";
import { useTheme, PALETTES, type Palette } from "../hooks/use-theme";
import { useLanguage, LanguageToggle } from "@/features/language";
import {
  Cpu,
  Sun,
  Moon,
  CircleHelp,
  Layers3,
  ChevronRight,
} from "lucide-react";
import { UserSessionControl, type AuthUser, useSession, signOut } from "@/features/auth";
import { HelpDialog } from "@/features/help";

export function Header({
  user: propUser,
  onSignOut: propSignOut,
}: {
  user?: AuthUser;
  onSignOut?: () => void;
} = {}) {
  const { theme, toggleTheme, palette, setPalette, mounted } = useTheme();
  const { translate } = useLanguage();
  const isLight = mounted && theme === "light";
  const { data: session } = useSession();
  const [helpOpen, setHelpOpen] = useState(false);

  const currentUser: AuthUser = propUser || (session?.user ? {
    id: session.user.id,
    name: session.user.name || session.user.email,
    email: session.user.email,
    role: (session.user as unknown as { role?: string }).role,
  } : {
    id: "admin-default",
    name: "Deimer Miranda",
    email: "d3im3r@gmail.com",
    role: "admin",
  });

  const handleSignOut = propSignOut || (() => {
    void signOut();
  });

  return (
    <div className="border-b border-app-grid/60 bg-app-panel sticky top-0 z-50 transition-colors duration-200">
      {/* Barra Principal (Exacta a microROS Studio) */}
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6">
        {/* Zona Izquierda: Marca e Identidad microROS Studio + d3im3r */}
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          {/* Icono Chip Cyan en caja */}
          <div className="grid size-8 shrink-0 place-items-center rounded-lg border border-app-cyan/30 bg-app-cyan/10 text-app-cyan">
            <Cpu size={18} />
          </div>

          {/* Nombre flasherLab Studio con Lab en Cyan */}
          <div className="whitespace-nowrap text-base font-semibold tracking-tight text-app-text">
            flasher<span className="text-app-cyan">Lab</span>{" "}
            <span className="font-normal text-app-muted">Studio</span>
          </div>

          {/* Badge de fase BETA con versión para trazabilidad */}
          <span className="hidden rounded border border-app-grid px-1.5 py-0.5 text-[9px] text-app-muted md:inline font-mono uppercase tracking-wider font-semibold">
            BETA 0.0.1
          </span>

          {/* Separador vertical y firma "created by: d3im3r" */}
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

        {/* Zona Derecha: Controles de Preferencias, Idioma, Tema y Sesión */}
        <nav aria-label="Preferences and help" className="flex items-center gap-1.5 sm:gap-2">
          {/* Selector de Idioma (con toggle dinámico EN / ES) */}
          <LanguageToggle />

          {/* Selector de Paleta / Tema (microROS Studio Palettes) */}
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

          {/* Selector de Tema Claro / Oscuro (Icono Sol / Luna) */}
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

          {/* Botón de Ayuda & Documentación */}
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="hidden sm:flex size-8 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg items-center justify-center text-app-muted hover:text-app-text transition shadow-sm cursor-pointer"
            title={translate("Help")}
            aria-label={translate("Help")}
          >
            <CircleHelp className="w-4 h-4" />
          </button>

          {/* Control de Sesión y Panel de Administración */}
          <UserSessionControl user={currentUser} onSignOut={handleSignOut} />
        </nav>
      </header>

      {/* Diálogo de Ayuda y Documentación */}
      <HelpDialog isOpen={helpOpen} onClose={() => setHelpOpen(false)} />

      {/* Barra de Migas de Pan (Breadcrumb sub-header) */}
      <div className="flex items-center gap-2 border-t border-app-grid/40 bg-app-panel/40 px-4 sm:px-6 py-2 text-[10px] font-mono text-app-muted uppercase tracking-wider">
        <Layers3 size={12} className="text-app-muted" />
        <span>PROJECTS</span>
        <ChevronRight size={12} className="text-app-muted/60" />
        <span className="text-app-cyan font-semibold">FLASHERLAB STUDIO</span>
      </div>
    </div>
  );
}
