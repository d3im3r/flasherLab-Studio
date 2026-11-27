"use client";

import Image from "next/image";
import { useTheme } from "../hooks/use-theme";
import {
  Cpu,
  Languages,
  Sun,
  Moon,
  CircleHelp,
  GitBranch,
  ArrowUpRight,
  Users,
  LogOut,
  Layers3,
  ChevronRight,
} from "lucide-react";

export function Header() {
  const { theme, toggleTheme, mounted } = useTheme();
  const isLight = mounted && theme === "light";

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
            BETA 0.2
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
          {/* Selector de Idioma EN (oculto en móvil pequeño) */}
          <button
            type="button"
            className="hidden sm:flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg text-xs font-mono text-app-text transition shadow-sm cursor-pointer"
            title="Language"
          >
            <Languages className="w-3.5 h-3.5 text-app-muted" />
            <span>EN</span>
          </button>

          {/* Selector de Perfil / Workspace */}
          <select
            className="hidden sm:inline-block h-8 rounded-lg border border-app-grid bg-app-panel px-2.5 text-xs text-app-text font-mono focus:border-app-cyan focus:outline-none cursor-pointer"
            defaultValue="d3im3r"
          >
            <option value="d3im3r">d3im3r</option>
          </select>

          {/* Selector de Tema Claro / Oscuro (Icono Sol / Luna) */}
          <button
            type="button"
            onClick={toggleTheme}
            className="size-8 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg flex items-center justify-center text-app-text transition shadow-sm cursor-pointer"
            title={isLight ? "Switch to dark theme" : "Switch to light theme"}
            aria-label="Switch theme"
          >
            {isLight ? (
              <Moon className="w-4 h-4 text-app-primary" />
            ) : (
              <Sun className="w-4 h-4 text-app-primary" />
            )}
          </button>

          {/* Botón de Ayuda */}
          <button
            type="button"
            className="hidden sm:flex size-8 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg items-center justify-center text-app-muted hover:text-app-text transition shadow-sm cursor-pointer"
            title="Help"
            aria-label="Help"
          >
            <CircleHelp className="w-4 h-4" />
          </button>

          {/* Botón Base Project */}
          <a
            href="https://github.com/d3im3r/microROS-Studio"
            target="_blank"
            rel="noreferrer"
            className="hidden md:flex items-center gap-1.5 h-8 px-3 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg text-xs font-medium text-app-text transition shadow-sm"
            title="Base project"
          >
            <GitBranch className="w-3.5 h-3.5 text-app-cyan" />
            <span>Base project</span>
            <ArrowUpRight className="w-3 h-3 text-app-muted" />
          </a>

          {/* Botón Admin Panel */}
          <button
            type="button"
            className="flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-lg border border-app-cyan/40 bg-app-cyan/10 hover:bg-app-cyan/20 text-xs font-medium text-app-cyan transition shadow-sm cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Admin panel</span>
          </button>

          {/* Nombre de usuario */}
          <span className="text-xs text-app-muted font-medium hidden xl:inline pl-1">
            Deimer Miranda
          </span>

          {/* Botón Salir */}
          <button
            type="button"
            className="hidden sm:flex size-8 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg items-center justify-center text-app-muted hover:text-app-red transition shadow-sm cursor-pointer"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </nav>
      </header>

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
