import { useState, type CSSProperties } from 'react';
import { ArrowLeft, EyeOff, Gift, MailOpen, Sparkles } from 'lucide-react';
import type { GroupRevealPayload, PersonalRevealPayload } from '../types/secretSanta';
import { playRevealChime } from '../utils/secretSanta';
import { ResilientImage } from './ResilientImage';

const GIFT_REVEAL_IMAGE = '/src/assets/images/gift_reveal_box_1797626107819.jpg';

const CONFETTI_SPECS = [
  { tx: '-95px', ty: '-55px', rot: '-160deg', color: '#A61C1C', left: '46%', top: '38%' },
  { tx: '-55px', ty: '-85px', rot: '140deg', color: '#164E32', left: '48%', top: '36%' },
  { tx: '10px', ty: '-95px', rot: '-90deg', color: '#C59B38', left: '50%', top: '36%' },
  { tx: '65px', ty: '-80px', rot: '190deg', color: '#A61C1C', left: '52%', top: '36%' },
  { tx: '105px', ty: '-45px', rot: '240deg', color: '#164E32', left: '54%', top: '38%' },
  { tx: '-115px', ty: '20px', rot: '-210deg', color: '#C59B38', left: '45%', top: '42%' },
  { tx: '115px', ty: '25px', rot: '185deg', color: '#C59B38', left: '55%', top: '42%' },
  { tx: '-70px', ty: '65px', rot: '120deg', color: '#164E32', left: '47%', top: '44%' },
  { tx: '75px', ty: '70px', rot: '-150deg', color: '#A61C1C', left: '53%', top: '44%' },
  { tx: '-20px', ty: '85px', rot: '200deg', color: '#A61C1C', left: '49%', top: '45%' },
  { tx: '25px', ty: '90px', rot: '-180deg', color: '#164E32', left: '51%', top: '45%' },
];

export type RevealMode =
  | { kind: 'personal'; payload: PersonalRevealPayload; isDemo?: boolean }
  | { kind: 'group'; payload: GroupRevealPayload }
  | { kind: 'invalid' };

interface RevealViewProps {
  mode: RevealMode;
  onCreateOwn: () => void;
  onExitDemo?: () => void;
}

export function RevealView({ mode, onCreateOwn, onExitDemo }: RevealViewProps) {
  const [selectedPairIndex, setSelectedPairIndex] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  if (mode.kind === 'invalid') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E3E7E3] bg-white text-[#A61C1C]">
          <Gift className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#13221B] [text-wrap:balance]">
          Este link no es válido o está incompleto
        </h1>
        <p className="text-base text-[#52665B]">
          Pedile a quien organizó el sorteo que te vuelva a reenviar tu enlace completo por
          WhatsApp.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={onCreateOwn}
            className="min-h-[48px] rounded-xl bg-[#A61C1C] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#8B1515] cursor-pointer"
          >
            Crear un nuevo Amigo Invisible
          </button>
        </div>
      </div>
    );
  }

  const eventTitle =
    (mode.kind === 'personal' ? mode.payload.t : mode.payload.t) ||
    'Amigo Invisible de Navidad';
  const budget = mode.kind === 'personal' ? mode.payload.b : mode.payload.b;
  const date = mode.kind === 'personal' ? mode.payload.d : mode.payload.d;
  const note = mode.kind === 'personal' ? mode.payload.n : mode.payload.n;

  const metaParts: string[] = [];
  if (date) metaParts.push(date);
  if (budget) metaParts.push(`Presupuesto: ${budget}`);

  const currentGiver =
    mode.kind === 'personal'
      ? mode.payload.g
      : selectedPairIndex !== null
        ? mode.payload.p[selectedPairIndex][0]
        : null;

  const currentReceiver =
    mode.kind === 'personal'
      ? mode.payload.r
      : selectedPairIndex !== null
        ? mode.payload.p[selectedPairIndex][1]
        : null;

  function handleRevealClick() {
    playRevealChime();
    setRevealed(true);
    setBurstKey((prev) => prev + 1);
  }

  function handleHideClick() {
    setRevealed(false);
  }

  function handleChangeGroupPerson() {
    setRevealed(false);
    setSelectedPairIndex(null);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-14 space-y-6">
      {mode.kind === 'personal' && mode.isDemo && onExitDemo && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4DCD6] bg-white px-4 py-3 text-sm">
          <span className="text-[#52665B]">
            <strong className="font-semibold text-[#13221B]">Vista de ejemplo:</strong> así ven el
            link tus amigos cuando lo abren desde WhatsApp.
          </span>
          <button
            type="button"
            onClick={onExitDemo}
            className="inline-flex items-center gap-1.5 font-semibold text-[#A61C1C] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver a mi sorteo
          </button>
        </div>
      )}

      {/* Editorial 2-column Reveal Card (Stacks cleanly on mobile, stretches nicely on desktop) */}
      <div className="overflow-hidden rounded-3xl border border-[#E3E7E3] bg-white grid grid-cols-1 lg:grid-cols-12">
        {/* Visual Side */}
        <div className="relative lg:col-span-5 aspect-[16/10] lg:aspect-auto bg-[#EEF1EE]">
          <ResilientImage
            src={GIFT_REVEAL_IMAGE}
            alt="Regalo navideño envuelto en papel kraft con cinta roja y rama de pino"
            className="h-full w-full object-cover"
            fallbackLabel={eventTitle}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 text-white space-y-1">
            <p className="font-display text-2xl font-semibold leading-snug">{eventTitle}</p>
            {metaParts.length > 0 && (
              <p className="text-xs font-medium text-white/90">{metaParts.join(' · ')}</p>
            )}
          </div>
        </div>

        {/* Interactive Reveal Stage */}
        <div className="relative lg:col-span-7 flex flex-col justify-between p-6 sm:p-10 lg:p-12">
          {/* Confetti Burst (Compositor-only transforms) */}
          {revealed && burstKey > 0 && (
            <div
              key={burstKey}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              {CONFETTI_SPECS.map((piece, idx) => (
                <span
                  key={idx}
                  className="confetti-piece absolute h-2.5 w-2 rounded-xs"
                  style={
                    {
                      left: piece.left,
                      top: piece.top,
                      backgroundColor: piece.color,
                      '--tx': piece.tx,
                      '--ty': piece.ty,
                      '--rot': piece.rot,
                    } as CSSProperties
                  }
                />
              ))}
            </div>
          )}

          {/* Group Mode Step 1: Select Who You Are */}
          {mode.kind === 'group' && selectedPairIndex === null ? (
            <div className="space-y-6 my-auto">
              <div className="space-y-2">
                <p className="text-sm font-medium text-[#164E32]">Sobre grupal</p>
                <h1 className="font-display text-3xl font-semibold text-[#13221B] sm:text-4xl [text-wrap:balance]">
                  ¿Quién sos?
                </h1>
                <p className="text-base text-[#52665B]">
                  Elegí solo tu propio nombre para abrir tu sobre secreto del Amigo Invisible.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {mode.payload.p.map(([giverName], idx) => (
                  <button
                    key={`${giverName}-${idx}`}
                    type="button"
                    onClick={() => setSelectedPairIndex(idx)}
                    className="flex min-h-[50px] items-center justify-between rounded-xl border border-[#D4DCD6] bg-[#F8F9F7] px-4 py-3 text-left text-base font-semibold text-[#13221B] transition-colors hover:border-[#164E32] hover:bg-white cursor-pointer"
                  >
                    <span className="truncate">{giverName}</span>
                    <span className="text-xs font-medium text-[#52665B] shrink-0 ml-2">
                      Elegir →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : !revealed ? (
            /* Sealed Envelope State (Personal or Group Step 2) */
            <div className="my-auto space-y-7">
              <div className="space-y-3">
                {mode.kind === 'group' && (
                  <button
                    type="button"
                    onClick={handleChangeGroupPerson}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52665B] hover:text-[#13221B] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Cambiar nombre
                  </button>
                )}

                <h1 className="font-display text-3xl font-semibold text-[#13221B] sm:text-4xl [text-wrap:balance]">
                  ¡Hola, {currentGiver}!
                </h1>
                <p className="max-w-md text-base leading-relaxed text-[#52665B]">
                  Tu sobre secreto del Amigo Invisible está cerrado. Asegurate de que nadie esté
                  mirando tu pantalla y apretá el botón para descubrir quién te tocó.
                </p>
              </div>

              {note && (
                <div className="border-t border-b border-[#EEF1EE] py-3.5 text-sm text-[#52665B]">
                  <span className="font-semibold text-[#13221B]">Nota del grupo: </span>
                  {note}
                </div>
              )}

              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={handleRevealClick}
                  className="flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#A61C1C] px-6 py-4 text-base font-semibold text-white transition-transform duration-150 hover:bg-[#8B1515] active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A61C1C]"
                >
                  <MailOpen className="h-5 w-5" aria-hidden="true" />
                  <span>Descubrir mi Amigo Invisible</span>
                </button>
                <p className="text-center text-xs text-[#7A8C82]">
                  Podés volver a ocultar el nombre enseguida si alguien pasa cerca.
                </p>
              </div>
            </div>
          ) : (
            /* Revealed State */
            <div className="animate-reveal my-auto space-y-7">
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#164E32]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>¡Sobre abierto para {currentGiver}!</span>
                </p>
                <p className="text-base text-[#52665B]">Esta Navidad te toca regalarle a:</p>
              </div>

              {/* Embossed Stationery Name Frame */}
              <div className="rounded-2xl border border-[#D4DCD6] bg-[#F8F9F7] px-6 py-8 text-center space-y-2">
                <p className="font-display text-4xl font-bold tracking-tight text-[#A61C1C] sm:text-5xl [text-wrap:balance]">
                  {currentReceiver}
                </p>
                <p className="text-xs font-medium text-[#52665B]">
                  Guardá el secreto hasta el momento de abrir los regalos
                </p>
              </div>

              {(metaParts.length > 0 || note) && (
                <div className="space-y-1.5 border-t border-[#EEF1EE] pt-4 text-sm text-[#52665B]">
                  {metaParts.length > 0 && (
                    <p className="font-medium text-[#13221B]">{metaParts.join(' · ')}</p>
                  )}
                  {note && <p>{note}</p>}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleHideClick}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#D4DCD6] bg-white px-5 py-3 text-sm font-semibold text-[#13221B] transition-colors hover:bg-[#F8F9F7] cursor-pointer"
                >
                  <EyeOff className="h-4 w-4 text-[#52665B]" aria-hidden="true" />
                  <span>Ocultar nombre</span>
                </button>

                {mode.kind === 'group' && (
                  <button
                    type="button"
                    onClick={handleChangeGroupPerson}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl px-4 py-3 text-sm font-medium text-[#52665B] hover:text-[#13221B] cursor-pointer"
                  >
                    Volver a la lista
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subtle Footer CTA for Participants */}
      {!(mode.kind === 'personal' && mode.isDemo) && (
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={onCreateOwn}
            className="text-sm font-medium text-[#52665B] hover:text-[#13221B] hover:underline underline-offset-4 cursor-pointer"
          >
            ¿Querés organizar tu propio sorteo de Navidad? Creá tu Amigo Invisible
          </button>
        </div>
      )}
    </div>
  );
}
