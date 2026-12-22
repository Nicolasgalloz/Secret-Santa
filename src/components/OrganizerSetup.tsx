import { useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Plus,
  Shuffle,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  EventDetails,
  ExclusionPair,
  ForcedAssignment,
  Participant,
} from '../types/secretSanta';
import { ResilientImage } from './ResilientImage';

const HERO_ENVELOPE_IMAGE = '/src/assets/images/christmas_envelope_hero_1797626106367.jpg';

const SAMPLE_NAMES = ['Sofía', 'Mateo', 'Valentina', 'Lucas', 'Camila', 'Tomás'];

interface OrganizerSetupProps {
  participants: Participant[];
  exclusions: ExclusionPair[];
  forcedAssignments: ForcedAssignment[];
  event: EventDetails;
  errorMessage: string | null;
  onParticipantsChange: (next: Participant[]) => void;
  onExclusionsChange: (next: ExclusionPair[]) => void;
  onForcedAssignmentsChange: (next: ForcedAssignment[]) => void;
  onEventChange: (next: EventDetails) => void;
  onRunDraw: () => void;
  onPreviewDemo: () => void;
}

export function OrganizerSetup({
  participants,
  exclusions,
  forcedAssignments,
  event,
  errorMessage,
  onParticipantsChange,
  onExclusionsChange,
  onForcedAssignmentsChange,
  onEventChange,
  onRunDraw,
  onPreviewDemo,
}: OrganizerSetupProps) {
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [showPhoneField, setShowPhoneField] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [exFrom, setExFrom] = useState('');
  const [exTo, setExTo] = useState('');
  const [exBidirectional, setExBidirectional] = useState(false);
  const [forcedFrom, setForcedFrom] = useState('');
  const [forcedTo, setForcedTo] = useState('');
  const [inputHint, setInputHint] = useState<string | null>(null);

  function addParticipantsFromInput(rawName: string, rawPhone?: string) {
    const trimmed = rawName.trim();
    if (!trimmed) return;

    // Support pasting multiple comma or newline separated names at once
    const pieces = trimmed
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (pieces.length === 0) return;

    const existingLower = new Set(participants.map((p) => p.name.toLowerCase()));
    const added: Participant[] = [];
    const duplicates: string[] = [];

    for (const piece of pieces) {
      if (existingLower.has(piece.toLowerCase())) {
        duplicates.push(piece);
        continue;
      }
      existingLower.add(piece.toLowerCase());
      added.push({
        id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: piece,
        phone: pieces.length === 1 && rawPhone?.trim() ? rawPhone.trim() : undefined,
      });
    }

    if (added.length > 0) {
      onParticipantsChange([...participants, ...added]);
    }

    if (duplicates.length > 0) {
      setInputHint(`Ya estaba en la lista: ${duplicates.join(', ')}`);
    } else {
      setInputHint(null);
    }

    setNameInput('');
    setPhoneInput('');
  }

  function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    addParticipantsFromInput(nameInput, phoneInput);
  }

  function handleNameKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addParticipantsFromInput(nameInput, phoneInput);
    }
  }

  function handleRemoveParticipant(id: string) {
    onParticipantsChange(participants.filter((p) => p.id !== id));
    onExclusionsChange(exclusions.filter((ex) => ex.fromId !== id && ex.toId !== id));
    onForcedAssignmentsChange(
      forcedAssignments.filter((f) => f.fromId !== id && f.toId !== id)
    );
  }

  function handleUpdatePhone(id: string, phone: string) {
    onParticipantsChange(
      participants.map((p) => (p.id === id ? { ...p, phone: phone || undefined } : p))
    );
  }

  function handleLoadSample() {
    const existingLower = new Set(participants.map((p) => p.name.toLowerCase()));
    const fresh = SAMPLE_NAMES.filter((n) => !existingLower.has(n.toLowerCase())).map(
      (name, idx) => ({
        id: `sample_${Date.now()}_${idx}`,
        name,
      })
    );
    if (fresh.length > 0) {
      onParticipantsChange([...participants, ...fresh]);
      setInputHint(null);
    }
  }

  function handleAddExclusion() {
    if (!exFrom || !exTo || exFrom === exTo) return;
    const alreadyExists = exclusions.some(
      (ex) =>
        (ex.fromId === exFrom && ex.toId === exTo) ||
        (ex.bidirectional && ex.fromId === exTo && ex.toId === exFrom)
    );
    if (alreadyExists) return;

    onExclusionsChange([
      ...exclusions,
      {
        id: `ex_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        fromId: exFrom,
        toId: exTo,
        bidirectional: exBidirectional,
      },
    ]);
    setExFrom('');
    setExTo('');
  }

  function handleRemoveExclusion(id: string) {
    onExclusionsChange(exclusions.filter((ex) => ex.id !== id));
  }

  function handleAddForced() {
    if (!forcedFrom || !forcedTo || forcedFrom === forcedTo) return;
    const filtered = forcedAssignments.filter(
      (f) => f.fromId !== forcedFrom && f.toId !== forcedTo
    );
    onForcedAssignmentsChange([
      ...filtered,
      {
        id: `force_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        fromId: forcedFrom,
        toId: forcedTo,
      },
    ]);
    setForcedFrom('');
    setForcedTo('');
  }

  function handleRemoveForced(id: string) {
    onForcedAssignmentsChange(forcedAssignments.filter((f) => f.id !== id));
  }

  const nameById = new Map(participants.map((p) => [p.id, p.name]));
  const canDraw = participants.length >= 3;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Main 2-column balanced workspace */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Setup Workspace */}
        <section id="participantes" className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-[#13221B] sm:text-4xl lg:text-[2.65rem] [text-wrap:balance]">
              Organizá tu Amigo Invisible de Navidad sin arruinar la sorpresa
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#52665B]">
              Cargá los nombres de tus amigos o familiares, sorteá al azar y mandale a cada uno su
              link por WhatsApp para que apriete un botón y descubra quién le tocó.
            </p>
          </div>

          {/* Primary Setup Surface */}
          <div className="rounded-2xl border border-[#E3E7E3] bg-white p-5 sm:p-7 space-y-6">
            {/* Step 1: Add Participants */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#13221B]">
                    Participantes
                  </h2>
                  <p className="text-sm text-[#52665B] tabular-nums">
                    {participants.length === 0
                      ? 'Sumá al menos 3 personas (podés pegar varios nombres separados por coma)'
                      : `${participants.length} ${participants.length === 1 ? 'persona agregada' : 'personas agregadas'} · Mínimo 3`}
                  </p>
                </div>

                {participants.length === 0 && (
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="text-sm font-medium text-[#164E32] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    Cargar ejemplo
                  </button>
                )}
              </div>

              <form onSubmit={handleAddSubmit} className="space-y-3">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="flex-1">
                    <label htmlFor="participant-name" className="sr-only">
                      Nombre del participante
                    </label>
                    <input
                      id="participant-name"
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      onKeyDown={handleNameKeyDown}
                      placeholder="Ej: Sofía, Mateo, Lucía..."
                      autoComplete="off"
                      className="h-12 w-full rounded-xl border border-[#D4DCD6] bg-[#F8F9F7] px-4 text-base text-[#13221B] placeholder:text-[#7A8C82] transition-colors focus:border-[#164E32] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {showPhoneField && (
                    <div className="sm:w-48">
                      <label htmlFor="participant-phone" className="sr-only">
                        Número de WhatsApp opcional
                      </label>
                      <input
                        id="participant-phone"
                        type="tel"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="WhatsApp (opcional)"
                        autoComplete="off"
                        className="h-12 w-full rounded-xl border border-[#D4DCD6] bg-[#F8F9F7] px-4 text-sm text-[#13221B] placeholder:text-[#7A8C82] transition-colors focus:border-[#164E32] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!nameInput.trim()}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#13221B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1E352B] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Agregar
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52665B]">
                  <button
                    type="button"
                    onClick={() => setShowPhoneField((prev) => !prev)}
                    className="font-medium text-[#52665B] hover:text-[#13221B] hover:underline underline-offset-4 cursor-pointer"
                  >
                    {showPhoneField
                      ? 'Ocultar campo de teléfono'
                      : '+ Agregar número de WhatsApp (opcional)'}
                  </button>
                  {inputHint && <span className="font-medium text-[#A61C1C]">{inputHint}</span>}
                </div>
              </form>

              {/* Participant List */}
              {participants.length > 0 ? (
                <ul className="divide-y divide-[#EEF1EE] border-t border-b border-[#EEF1EE]">
                  {participants.map((person, index) => (
                    <li
                      key={person.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="w-6 text-xs font-medium text-[#7A8C82] tabular-nums shrink-0">
                          {String(index + 1).padStart(2, '0')}.
                        </span>
                        <span className="truncate text-base font-medium text-[#13221B]">
                          {person.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {showPhoneField && (
                          <input
                            type="tel"
                            value={person.phone ?? ''}
                            onChange={(e) => handleUpdatePhone(person.id, e.target.value)}
                            placeholder="Sin número"
                            aria-label={`Número de WhatsApp de ${person.name}`}
                            className="h-9 w-36 rounded-lg border border-[#E3E7E3] bg-[#F8F9F7] px-2.5 text-xs text-[#13221B] placeholder:text-[#8E9E95] focus:border-[#164E32] focus:bg-white focus:outline-none"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveParticipant(person.id)}
                          aria-label={`Quitar a ${person.name}`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#7A8C82] transition-colors hover:bg-[#FEF2F2] hover:text-[#A61C1C] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 border-t border-b border-[#EEF1EE] py-8 text-center">
                  <UserPlus className="h-5 w-5 text-[#7A8C82]" aria-hidden="true" />
                  <p className="text-sm text-[#52665B]">
                    Todavía no sumaste participantes. Escribí el primer nombre arriba.
                  </p>
                </div>
              )}
            </div>

            {/* Optional Expandable: Event Details */}
            <div className="border-t border-[#EEF1EE] pt-4">
              <button
                type="button"
                onClick={() => setShowDetails((prev) => !prev)}
                aria-expanded={showDetails}
                className="flex min-h-[44px] w-full items-center justify-between text-left text-sm font-semibold text-[#13221B] hover:text-[#164E32] cursor-pointer"
              >
                <span>Detalles del encuentro (título, presupuesto, fecha)</span>
                {showDetails ? (
                  <ChevronUp className="h-4 w-4 text-[#52665B]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#52665B]" aria-hidden="true" />
                )}
              </button>

              {showDetails && (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="event-title"
                      className="mb-1 block text-xs font-medium text-[#52665B]"
                    >
                      Nombre del grupo
                    </label>
                    <input
                      id="event-title"
                      type="text"
                      value={event.title}
                      onChange={(e) => onEventChange({ ...event, title: e.target.value })}
                      placeholder="Ej: Navidad en familia 2026"
                      className="h-11 w-full rounded-xl border border-[#D4DCD6] bg-[#F8F9F7] px-3.5 text-sm text-[#13221B] placeholder:text-[#7A8C82] focus:border-[#164E32] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="event-budget"
                      className="mb-1 block text-xs font-medium text-[#52665B]"
                    >
                      Presupuesto sugerido
                    </label>
                    <input
                      id="event-budget"
                      type="text"
                      value={event.budget}
                      onChange={(e) => onEventChange({ ...event, budget: e.target.value })}
                      placeholder="Ej: $20.000 o 25 €"
                      className="h-11 w-full rounded-xl border border-[#D4DCD6] bg-[#F8F9F7] px-3.5 text-sm text-[#13221B] placeholder:text-[#7A8C82] focus:border-[#164E32] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="event-date"
                      className="mb-1 block text-xs font-medium text-[#52665B]"
                    >
                      Fecha de entrega
                    </label>
                    <input
                      id="event-date"
                      type="text"
                      value={event.date}
                      onChange={(e) => onEventChange({ ...event, date: e.target.value })}
                      placeholder="Ej: 24 de diciembre"
                      className="h-11 w-full rounded-xl border border-[#D4DCD6] bg-[#F8F9F7] px-3.5 text-sm text-[#13221B] placeholder:text-[#7A8C82] focus:border-[#164E32] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="event-note"
                      className="mb-1 block text-xs font-medium text-[#52665B]"
                    >
                      Nota para todos (opcional)
                    </label>
                    <input
                      id="event-note"
                      type="text"
                      value={event.note}
                      onChange={(e) => onEventChange({ ...event, note: e.target.value })}
                      placeholder="Ej: Traer el regalo envuelto con una pista"
                      className="h-11 w-full rounded-xl border border-[#D4DCD6] bg-[#F8F9F7] px-3.5 text-sm text-[#13221B] placeholder:text-[#7A8C82] focus:border-[#164E32] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Optional Expandable: Rules (Forced & Exclusions) */}
            {participants.length >= 3 && (
              <div className="border-t border-[#EEF1EE] pt-4">
                <button
                  type="button"
                  onClick={() => setShowRules((prev) => !prev)}
                  aria-expanded={showRules}
                  className="flex min-h-[44px] w-full items-center justify-between text-left text-sm font-semibold text-[#13221B] hover:text-[#164E32] cursor-pointer"
                >
                  <span>
                    Condiciones del sorteo (fijas y restricciones)
                    {forcedAssignments.length + exclusions.length > 0
                      ? ` · ${forcedAssignments.length + exclusions.length} activas`
                      : ''}
                  </span>
                  {showRules ? (
                    <ChevronUp className="h-4 w-4 text-[#52665B]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#52665B]" aria-hidden="true" />
                  )}
                </button>

                {showRules && (
                  <div className="mt-4 space-y-6">
                    {/* Sub-section 1: Forced Assignments ("sí o sí") */}
                    <div className="space-y-3">
                      <div>
                        <h3 className="text-xs font-semibold text-[#13221B]">
                          Asignaciones fijas (le toca sí o sí)
                        </h3>
                        <p className="text-xs text-[#52665B]">
                          Garantiza que una persona le regale obligatoriamente a otra.
                        </p>
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <select
                          value={forcedFrom}
                          onChange={(e) => setForcedFrom(e.target.value)}
                          aria-label="Persona que regala (asignación fija)"
                          className="h-11 flex-1 rounded-xl border border-[#D4DCD6] bg-[#F8F9F7] px-3 text-sm text-[#13221B] focus:border-[#164E32] focus:bg-white focus:outline-none"
                        >
                          <option value="">A quién...</option>
                          {participants.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>

                        <span className="text-center text-xs font-medium text-[#52665B] whitespace-nowrap">
                          le toca sí o sí
                        </span>

                        <select
                          value={forcedTo}
                          onChange={(e) => setForcedTo(e.target.value)}
                          aria-label="Persona que recibe (asignación fija)"
                          className="h-11 flex-1 rounded-xl border border-[#D4DCD6] bg-[#F8F9F7] px-3 text-sm text-[#13221B] focus:border-[#164E32] focus:bg-white focus:outline-none"
                        >
                          <option value="">Elegir persona...</option>
                          {participants
                            .filter((p) => p.id !== forcedFrom)
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                        </select>

                        <button
                          type="button"
                          onClick={handleAddForced}
                          disabled={!forcedFrom || !forcedTo || forcedFrom === forcedTo}
                          className="h-11 rounded-xl border border-[#D4DCD6] bg-white px-4 text-sm font-medium text-[#13221B] hover:bg-[#F8F9F7] disabled:opacity-45 whitespace-nowrap cursor-pointer"
                        >
                          Agregar
                        </button>
                      </div>

                      {forcedAssignments.length > 0 && (
                        <ul className="divide-y divide-[#EEF1EE] border-t border-[#EEF1EE]">
                          {forcedAssignments.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-center justify-between py-2 text-sm text-[#13221B]"
                            >
                              <span>
                                A <strong>{nameById.get(item.fromId)}</strong> le toca sí o sí{' '}
                                <strong className="text-[#164E32]">{nameById.get(item.toId)}</strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveForced(item.id)}
                                aria-label="Quitar asignación fija"
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#7A8C82] hover:text-[#A61C1C] cursor-pointer"
                              >
                                <X className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Sub-section 2: Exclusions ("no le puede tocar") */}
                    <div className="space-y-3 border-t border-[#EEF1EE] pt-4">
                      <div>
                        <h3 className="text-xs font-semibold text-[#13221B]">
                          Restricciones (no le puede tocar)
                        </h3>
                        <p className="text-xs text-[#52665B]">
                          Evitá que una persona saque a otra en el sorteo.
                        </p>
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <select
                          value={exFrom}
                          onChange={(e) => setExFrom(e.target.value)}
                          aria-label="Primera persona de la restricción"
                          className="h-11 flex-1 rounded-xl border border-[#D4DCD6] bg-[#F8F9F7] px-3 text-sm text-[#13221B] focus:border-[#164E32] focus:bg-white focus:outline-none"
                        >
                          <option value="">A quién...</option>
                          {participants.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>

                        <span className="text-center text-xs font-medium text-[#52665B] whitespace-nowrap">
                          no le puede tocar
                        </span>

                        <select
                          value={exTo}
                          onChange={(e) => setExTo(e.target.value)}
                          aria-label="Segunda persona de la restricción"
                          className="h-11 flex-1 rounded-xl border border-[#D4DCD6] bg-[#F8F9F7] px-3 text-sm text-[#13221B] focus:border-[#164E32] focus:bg-white focus:outline-none"
                        >
                          <option value="">Elegir persona...</option>
                          {participants
                            .filter((p) => p.id !== exFrom)
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                        </select>

                        <button
                          type="button"
                          onClick={handleAddExclusion}
                          disabled={!exFrom || !exTo || exFrom === exTo}
                          className="h-11 rounded-xl border border-[#D4DCD6] bg-white px-4 text-sm font-medium text-[#13221B] hover:bg-[#F8F9F7] disabled:opacity-45 whitespace-nowrap cursor-pointer"
                        >
                          Agregar
                        </button>
                      </div>

                      <label className="inline-flex items-center gap-2 text-xs text-[#52665B] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={exBidirectional}
                          onChange={(e) => setExBidirectional(e.target.checked)}
                          className="h-4 w-4 rounded border-[#D4DCD6] accent-[#164E32]"
                        />
                        <span>Aplicar en ambos sentidos (ninguno de los dos se toca)</span>
                      </label>

                      {exclusions.length > 0 && (
                        <ul className="divide-y divide-[#EEF1EE] border-t border-[#EEF1EE]">
                          {exclusions.map((ex) => (
                            <li
                              key={ex.id}
                              className="flex items-center justify-between py-2 text-sm text-[#13221B]"
                            >
                              <span>
                                {ex.bidirectional ? (
                                  <>
                                    <strong>{nameById.get(ex.fromId)}</strong> ↔{' '}
                                    <strong>{nameById.get(ex.toId)}</strong> (no se regalan entre
                                    sí)
                                  </>
                                ) : (
                                  <>
                                    A <strong>{nameById.get(ex.fromId)}</strong> no le toca{' '}
                                    <strong className="text-[#A61C1C]">
                                      {nameById.get(ex.toId)}
                                    </strong>
                                  </>
                                )}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveExclusion(ex.id)}
                                aria-label="Quitar restricción"
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#7A8C82] hover:text-[#A61C1C] cursor-pointer"
                              >
                                <X className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Inline Error */}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]"
              >
                {errorMessage}
              </div>
            )}

            {/* Primary Draw CTA */}
            <div className="pt-1 space-y-2.5">
              <button
                type="button"
                id="btn-sortear"
                onClick={onRunDraw}
                disabled={!canDraw}
                className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#A61C1C] px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#8B1515] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A61C1C]"
              >
                <Shuffle className="h-5 w-5" aria-hidden="true" />
                <span>Realizar sorteo aleatorio</span>
              </button>
              <p className="text-center text-xs text-[#52665B]">
                Nadie se toca a sí mismo y los resultados quedan ocultos para que vos también
                puedas jugar.
              </p>
            </div>
          </div>
        </section>

        {/* Right Column: Editorial Visual & How It Works */}
        <aside id="como-funciona" className="lg:col-span-5 space-y-6">
          <div className="overflow-hidden rounded-2xl border border-[#E3E7E3] bg-white">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#EEF1EE]">
              <ResilientImage
                src={HERO_ENVELOPE_IMAGE}
                alt="Sobre de papel de algodón con sello de lacre rojo y rama de pino navideño"
                className="h-full w-full object-cover"
                fallbackLabel="Sobres secretos de Navidad"
              />
            </div>

            <div className="p-6 space-y-5">
              <h2 className="font-display text-xl font-semibold text-[#13221B]">
                Cómo funciona
              </h2>

              <ol className="space-y-4 text-sm leading-relaxed text-[#52665B]">
                <li className="flex gap-3">
                  <span className="font-display text-base font-semibold text-[#A61C1C] tabular-nums shrink-0">
                    01.
                  </span>
                  <span>
                    <strong className="font-semibold text-[#13221B]">Cargá los nombres</strong> de
                    los amigos o familiares que participan.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-display text-base font-semibold text-[#A61C1C] tabular-nums shrink-0">
                    02.
                  </span>
                  <span>
                    <strong className="font-semibold text-[#13221B]">Sorteá al azar</strong> sin
                    ver los resultados: cada persona recibe su propio link cifrado.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-display text-base font-semibold text-[#A61C1C] tabular-nums shrink-0">
                    03.
                  </span>
                  <span>
                    <strong className="font-semibold text-[#13221B]">
                      Enviá cada link por WhatsApp
                    </strong>{' '}
                    (o compartí un link grupal). Al abrirlo, aprietan un botón y ven a quién les
                    toca regalarle.
                  </span>
                </li>
              </ol>

              <div className="border-t border-[#EEF1EE] pt-4 flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 text-xs text-[#52665B]">
                  <Users className="h-4 w-4 text-[#164E32]" aria-hidden="true" />
                  Sin registro ni descargas
                </span>
                <button
                  type="button"
                  onClick={onPreviewDemo}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#164E32] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  Ver ejemplo
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
