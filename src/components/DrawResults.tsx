import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Eye,
  Globe,
  Link2,
  Lock,
  MessageCircle,
  RotateCcw,
  Users,
} from 'lucide-react';
import type { DrawRecord } from '../types/secretSanta';
import {
  buildDirectSpoilerShareText,
  buildGroupRevealUrl,
  buildGroupShareText,
  buildPersonalRevealUrl,
  buildPersonalShareText,
  buildWhatsAppUrl,
  copyToClipboard,
  getAppBaseUrl,
  isPrivatePreviewUrl,
  normalizePublicBaseUrl,
} from '../utils/secretSanta';

type ShareMode = 'direct' | 'link';

interface DrawResultsProps {
  draw: DrawRecord;
  customBaseUrl: string;
  onCustomBaseUrlChange: (url: string) => void;
  onToggleSent: (giverId: string, forcedSent?: boolean) => void;
  onReshuffle: () => void;
  onEditList: () => void;
  onPreviewDemo: () => void;
}

export function DrawResults({
  draw,
  customBaseUrl,
  onCustomBaseUrlChange,
  onToggleSent,
  onReshuffle,
  onEditList,
  onPreviewDemo,
}: DrawResultsProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'reshuffle' | 'edit' | null>(null);
  const [urlDraft, setUrlDraft] = useState(customBaseUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [urlSaved, setUrlSaved] = useState(false);

  const activeBaseUrl = getAppBaseUrl(customBaseUrl);
  const usingPrivatePreview = isPrivatePreviewUrl(activeBaseUrl);

  // Default to direct spoiler-hidden WhatsApp messages when on private dev preview so it works immediately without publishing
  const [shareMode, setShareMode] = useState<ShareMode>(() =>
    usingPrivatePreview ? 'direct' : 'link'
  );

  const sentCount = draw.assignments.filter((a) => a.sent).length;
  const totalCount = draw.assignments.length;
  const progressPercent = totalCount > 0 ? Math.round((sentCount / totalCount) * 100) : 0;

  const groupUrl = buildGroupRevealUrl(draw.groupToken, customBaseUrl);
  const groupMessage = buildGroupShareText(draw.groupToken, draw.event, customBaseUrl);
  const groupWhatsAppUrl = buildWhatsAppUrl(groupMessage);

  function handleSavePublicUrl(e: FormEvent) {
    e.preventDefault();
    setUrlError(null);
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      onCustomBaseUrlChange('');
      setUrlSaved(false);
      return;
    }
    const normalized = normalizePublicBaseUrl(trimmed);
    if (!normalized) {
      setUrlError('Ingresá una URL válida (por ejemplo: https://tu-app.run.app).');
      return;
    }
    if (isPrivatePreviewUrl(normalized)) {
      setUrlError(
        'Esa sigue siendo una URL privada de vista previa (ais-dev). Pegá la URL pública o compartida.'
      );
      return;
    }
    onCustomBaseUrlChange(normalized);
    setUrlDraft(normalized);
    setUrlSaved(true);
    window.setTimeout(() => setUrlSaved(false), 2500);
  }

  async function handleCopy(id: string, text: string, markSentGiverId?: string) {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      if (markSentGiverId) {
        onToggleSent(markSentGiverId, true);
      }
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2200);
    }
  }

  const metaParts: string[] = [`${totalCount} participantes`];
  if (draw.event.date) metaParts.push(draw.event.date);
  if (draw.event.budget) metaParts.push(`Presupuesto: ${draw.event.budget}`);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12 space-y-8">
      {/* Header & Progress */}
      <div className="flex flex-col gap-4 border-b border-[#E3E7E3] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-[#164E32]">Sorteo listo</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#13221B] sm:text-4xl [text-wrap:balance]">
            {draw.event.title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#52665B] tabular-nums">
            {metaParts.map((part, idx) => (
              <span key={part} className="inline-flex items-center gap-2">
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span>{part}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="w-full md:w-64 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[#52665B] tabular-nums">
            <span>Sobres enviados</span>
            <span className="font-semibold text-[#13221B]">
              {sentCount} de {totalCount}
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-[#E3E7E3]"
            role="progressbar"
            aria-valuenow={sentCount}
            aria-valuemin={0}
            aria-valuemax={totalCount}
            aria-label="Progreso de sobres enviados"
          >
            <div
              className="h-full rounded-full bg-[#164E32] transition-transform duration-300 origin-left"
              style={{ transform: `scaleX(${progressPercent / 100})` }}
            />
          </div>
        </div>
      </div>

      {/* Share Mode Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Modo de envío por WhatsApp"
          className="inline-flex rounded-xl bg-[#EAEFEA] p-1 self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={shareMode === 'direct'}
            onClick={() => setShareMode('direct')}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              shareMode === 'direct'
                ? 'bg-white text-[#13221B] shadow-xs'
                : 'text-[#52665B] hover:text-[#13221B]'
            }`}
          >
            Mensaje oculto (sin link)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={shareMode === 'link'}
            onClick={() => setShareMode('link')}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              shareMode === 'link'
                ? 'bg-white text-[#13221B] shadow-xs'
                : 'text-[#52665B] hover:text-[#13221B]'
            }`}
          >
            Link con botón
          </button>
        </div>

        <p className="text-xs text-[#52665B]">
          {shareMode === 'direct'
            ? 'Funciona ya mismo sin publicar la app: el nombre viaja escondido detrás de "Leer más" en WhatsApp.'
            : 'Cada persona abre un enlace web y aprieta un botón para revelar el nombre.'}
        </p>
      </div>

      {/* Private Preview URL Warning (only when Link mode is selected on private preview) */}
      {shareMode === 'link' && usingPrivatePreview && (
        <div
          role="status"
          className="rounded-2xl border border-[#F5D0A9] bg-[#FFFBEB] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#78350F]">
                Los links en vista previa privada solo funcionan en tu cuenta
              </h2>
              <p className="text-sm leading-relaxed text-[#92400E]">
                Si no querés publicar la app, usá la pestaña{' '}
                <button
                  type="button"
                  onClick={() => setShareMode('direct')}
                  className="font-semibold underline underline-offset-2 cursor-pointer"
                >
                  Mensaje oculto (sin link)
                </button>{' '}
                que funciona directo en WhatsApp. Si preferís usar links, compartí o publicá la app
                y pegá acá abajo tu URL compartida/pública.
              </p>
            </div>
          </div>

          <form onSubmit={handleSavePublicUrl} className="flex flex-col gap-2.5 sm:flex-row">
            <label htmlFor="public-base-url" className="sr-only">
              URL pública o compartida de tu app
            </label>
            <input
              id="public-base-url"
              type="url"
              value={urlDraft}
              onChange={(e) => {
                setUrlDraft(e.target.value);
                if (urlError) setUrlError(null);
              }}
              placeholder="Pegá tu URL compartida o pública (ej: https://...)"
              className="h-11 flex-1 rounded-xl border border-[#E5C185] bg-white px-4 text-sm text-[#13221B] placeholder:text-[#7A8C82] focus:border-[#B45309] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#92400E] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#78350F] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="h-4 w-4" aria-hidden="true" />
              <span>Usar URL</span>
            </button>
          </form>

          {urlError && <p className="text-xs font-medium text-[#991B1B]">{urlError}</p>}
        </div>
      )}

      {/* Active Custom Public URL confirmation bar */}
      {shareMode === 'link' && !usingPrivatePreview && customBaseUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4DCD6] bg-white px-4 py-3 text-xs text-[#52665B]">
          <span className="inline-flex items-center gap-2 min-w-0">
            <Globe className="h-4 w-4 text-[#15803D] shrink-0" aria-hidden="true" />
            <span className="truncate">
              Generando links con:{' '}
              <strong className="font-semibold text-[#13221B]">{customBaseUrl}</strong>
              {urlSaved ? ' · ¡Guardado!' : ''}
            </span>
          </span>
          <button
            type="button"
            onClick={() => {
              onCustomBaseUrlChange('');
              setUrlDraft('');
            }}
            className="font-semibold text-[#52665B] hover:text-[#13221B] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
          >
            Cambiar URL
          </button>
        </div>
      )}

      {/* Main 2-column layout: Individual Shares (left) + Secondary Info & Controls (right) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Individual Shares */}
        <section id="enlaces-individuales" className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-[#E3E7E3] bg-white p-5 sm:p-7 space-y-5">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-semibold text-[#13221B]">
                {shareMode === 'direct'
                  ? 'Enviá cada mensaje oculto por WhatsApp'
                  : 'Enviá cada link privado por WhatsApp'}
              </h2>
              <p className="flex items-center gap-2 text-sm text-[#52665B]">
                <Lock className="h-4 w-4 text-[#164E32] shrink-0" aria-hidden="true" />
                <span>
                  {shareMode === 'direct'
                    ? 'El nombre va escondido en el medio del mensaje: vos no lo ves al enviar y tu contacto toca "Leer más" para verlo.'
                    : 'Los nombres sorteados están ocultos para que nadie (ni vos) arruine la sorpresa.'}
                </span>
              </p>
            </div>

            <ul className="divide-y divide-[#EEF1EE] border-t border-[#EEF1EE]">
              {draw.assignments.map((item, idx) => {
                const personalUrl = buildPersonalRevealUrl(item.personalToken, customBaseUrl);
                const message =
                  shareMode === 'direct'
                    ? buildDirectSpoilerShareText(item, draw.event)
                    : buildPersonalShareText(item, draw.event, customBaseUrl);
                const copyPayload = shareMode === 'direct' ? message : personalUrl;
                const waHref = buildWhatsAppUrl(message, item.giverPhone);
                const isCopied = copiedId === item.giverId;

                return (
                  <li
                    key={item.giverId}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleSent(item.giverId)}
                        aria-label={
                          item.sent
                            ? `Marcar a ${item.giverName} como pendiente`
                            : `Marcar a ${item.giverName} como enviado`
                        }
                        title={item.sent ? 'Enviado (tocar para desmarcar)' : 'Marcar como enviado'}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#52665B] hover:bg-[#F8F9F7] shrink-0 cursor-pointer"
                      >
                        {item.sent ? (
                          <CheckCircle2 className="h-5 w-5 text-[#15803D]" aria-hidden="true" />
                        ) : (
                          <Circle className="h-5 w-5 text-[#B5C1B8]" aria-hidden="true" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="text-xs font-medium text-[#7A8C82] tabular-nums">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span className="truncate text-base font-semibold text-[#13221B]">
                            {item.giverName}
                          </span>
                        </div>
                        <p className="text-xs text-[#52665B]">
                          {item.sent ? 'Enviado' : 'Pendiente de envío'}
                          {item.giverPhone ? ` · ${item.giverPhone}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap shrink-0 pl-13 sm:pl-0">
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onToggleSent(item.giverId, true)}
                        className={`inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                          item.sent
                            ? 'border border-[#D4DCD6] bg-[#F8F9F7] text-[#13221B] hover:bg-[#EEF1EE]'
                            : 'bg-[#15803D] text-white hover:bg-[#166534]'
                        }`}
                      >
                        <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.sent ? 'Reenviar' : 'Enviar por WhatsApp'}</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => handleCopy(item.giverId, copyPayload, item.giverId)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#D4DCD6] bg-white px-3.5 py-2 text-sm font-medium text-[#13221B] transition-colors hover:bg-[#F8F9F7] whitespace-nowrap cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                            <span className="text-[#15803D]">Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4 text-[#52665B]" aria-hidden="true" />
                            <span>{shareMode === 'direct' ? 'Copiar mensaje' : 'Copiar link'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Right: Context Card & Draw Controls */}
        <aside id="link-grupal" className="lg:col-span-5 space-y-6">
          {shareMode === 'direct' ? (
            <div className="rounded-2xl border border-[#E3E7E3] bg-white p-6 space-y-4">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#164E32]">Sin publicar ni instalar nada</p>
                <h2 className="font-display text-xl font-semibold text-[#13221B]">
                  Cómo funciona el mensaje oculto
                </h2>
                <p className="text-sm leading-relaxed text-[#52665B]">
                  Al tocar <strong>Enviar por WhatsApp</strong>, solo elegís el contacto y apretás
                  enviar. El nombre queda escondido entre líneas en blanco: vos no lo ves al
                  mandarlo y tu amigo solo tiene que tocar <strong>«Leer más»</strong> en WhatsApp
                  para descubrir quién le tocó.
                </p>
              </div>
              <div className="border-t border-[#EEF1EE] pt-4">
                <button
                  type="button"
                  onClick={() => setShareMode('link')}
                  className="text-sm font-semibold text-[#164E32] hover:underline underline-offset-4 cursor-pointer"
                >
                  ¿Preferís usar links web? Cambiar a «Link con botón» →
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E3E7E3] bg-white p-6 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#164E32]">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>Opción rápida para grupos</span>
                </div>
                <h2 className="font-display text-xl font-semibold text-[#13221B]">
                  Un solo link para el grupo de WhatsApp
                </h2>
                <p className="text-sm leading-relaxed text-[#52665B]">
                  Si preferís no mandar uno por uno, pegá este link en el grupo: cada participante
                  toca su nombre y aprieta el botón para ver a quién le regala.
                </p>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <a
                  href={groupWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Compartir en grupo de WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => handleCopy('group-link', groupUrl)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#D4DCD6] bg-white px-4 py-2.5 text-sm font-semibold text-[#13221B] transition-colors hover:bg-[#F8F9F7] whitespace-nowrap cursor-pointer"
                >
                  {copiedId === 'group-link' ? (
                    <>
                      <Check className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                      <span className="text-[#15803D]">Link grupal copiado</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-4 w-4 text-[#52665B]" aria-hidden="true" />
                      <span>Copiar link grupal</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Safe Preview & Draw Management */}
          <div className="rounded-2xl border border-[#E3E7E3] bg-white p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#13221B]">
              Opciones del sorteo
            </h3>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onPreviewDemo}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#D4DCD6] bg-[#F8F9F7] px-4 py-2.5 text-sm font-medium text-[#13221B] transition-colors hover:bg-[#EEF1EE] cursor-pointer"
              >
                <Eye className="h-4 w-4 text-[#164E32]" aria-hidden="true" />
                <span>Probar cómo ven el sobre (con ejemplo)</span>
              </button>

              {confirmAction === null ? (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setConfirmAction('reshuffle')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E3E7E3] bg-white px-3 py-2 text-sm font-medium text-[#52665B] transition-colors hover:border-[#D4DCD6] hover:text-[#13221B] whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Re-sortear</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmAction('edit')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E3E7E3] bg-white px-3 py-2 text-sm font-medium text-[#52665B] transition-colors hover:border-[#D4DCD6] hover:text-[#13221B] whitespace-nowrap cursor-pointer"
                  >
                    <span>Editar lista</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 space-y-3">
                  <p className="text-xs leading-relaxed text-[#7F1D1D]">
                    {confirmAction === 'reshuffle'
                      ? 'Si sorteás de nuevo, se generan asignaciones nuevas y los links que ya mandaste dejarán de coincidir.'
                      : 'Volver a la lista te permite editar nombres y generar un sorteo nuevo.'}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const action = confirmAction;
                        setConfirmAction(null);
                        if (action === 'reshuffle') onReshuffle();
                        else onEditList();
                      }}
                      className="min-h-[40px] flex-1 rounded-lg bg-[#A61C1C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#8B1515] cursor-pointer"
                    >
                      {confirmAction === 'reshuffle' ? 'Sí, sortear de nuevo' : 'Sí, editar lista'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction(null)}
                      className="min-h-[40px] rounded-lg border border-[#E3E7E3] bg-white px-3 py-1.5 text-xs font-medium text-[#13221B] hover:bg-[#F8F9F7] cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
