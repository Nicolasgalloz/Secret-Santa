interface TopBarProps {
  hasDraw: boolean;
  isRevealMode: boolean;
  isDemoReveal?: boolean;
  onGoHome: () => void;
  onPreviewDemo: () => void;
  onPrimaryAction: () => void;
}

export function TopBar({
  hasDraw,
  isRevealMode,
  isDemoReveal = false,
  onGoHome,
  onPreviewDemo,
  onPrimaryAction,
}: TopBarProps) {
  const lockToReveal = isRevealMode && !isDemoReveal;

  return (
    <header className="sticky top-0 z-30 border-b border-[#E3E7E3] bg-[#F8F9F7]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        {lockToReveal ? (
          <span className="font-display text-xl font-semibold tracking-tight text-[#13221B] whitespace-nowrap shrink-0">
            Amigo Invisible
          </span>
        ) : (
          <button
            type="button"
            onClick={onGoHome}
            className="font-display text-xl font-semibold tracking-tight text-[#13221B] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A61C1C]"
          >
            Amigo Invisible
          </button>
        )}

        {/* Zone 2: Clean single-line text navigation links */}
        {!isRevealMode && (
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52665B]"
          >
            <a
              href={hasDraw ? '#enlaces-individuales' : '#participantes'}
              className="hover:text-[#13221B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {hasDraw ? 'Links privados' : 'Participantes'}
            </a>
            <a
              href={hasDraw ? '#link-grupal' : '#como-funciona'}
              className="hover:text-[#13221B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {hasDraw ? 'Link grupal' : 'Cómo funciona'}
            </a>
            <button
              type="button"
              onClick={onPreviewDemo}
              className="hover:text-[#13221B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Probar sobre
            </button>
          </nav>
        )}

        {/* Zone 3: Single primary action (hidden on real participant reveal links) */}
        {!lockToReveal && (
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onPrimaryAction}
              className="min-h-[40px] rounded-lg bg-[#A61C1C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#8B1515] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A61C1C]"
            >
              {isDemoReveal
                ? 'Volver al sorteo'
                : hasDraw
                  ? 'Editar sorteo'
                  : 'Sortear ahora'}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
