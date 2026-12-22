import type {
  DrawAssignment,
  DrawRecord,
  EventDetails,
  ExclusionPair,
  ForcedAssignment,
  GroupRevealPayload,
  Participant,
  PersonalRevealPayload,
} from '../types/secretSanta';

const CIPHER_PEPPER = 'NavidadAmigoInvisible2026!#';
const MAGIC_BYTE = 0x53; // 'S'

function getRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  const array = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const limit = Math.floor(0xffffffff / maxExclusive) * maxExclusive;
    let rand = 0;
    do {
      crypto.getRandomValues(array);
      rand = array[0];
    } while (rand >= limit);
    return rand % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = getRandomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function keyByteAt(salt: number, index: number): number {
  const pepperCode = CIPHER_PEPPER.charCodeAt(index % CIPHER_PEPPER.length);
  return (pepperCode ^ ((salt * 31 + index * 17) & 0xff)) & 0xff;
}

function obfuscateJson(data: unknown): string {
  const encoder = new TextEncoder();
  const plain = encoder.encode(JSON.stringify(data));
  const salt = getRandomInt(254) + 1;
  const output = new Uint8Array(plain.length + 2);
  output[0] = MAGIC_BYTE ^ salt;
  output[1] = salt;
  for (let i = 0; i < plain.length; i++) {
    output[i + 2] = plain[i] ^ keyByteAt(salt, i);
  }
  return toBase64Url(output);
}

function deobfuscateJson<T>(token: string): T | null {
  try {
    const cleaned = token.trim();
    if (!cleaned || cleaned.length < 4) return null;
    const raw = fromBase64Url(cleaned);
    if (raw.length < 3) return null;
    const salt = raw[1];
    if ((raw[0] ^ salt) !== MAGIC_BYTE) return null;
    const plain = new Uint8Array(raw.length - 2);
    for (let i = 0; i < plain.length; i++) {
      plain[i] = raw[i + 2] ^ keyByteAt(salt, i);
    }
    const decoder = new TextDecoder();
    return JSON.parse(decoder.decode(plain)) as T;
  } catch {
    return null;
  }
}

export function encodePersonalToken(payload: PersonalRevealPayload): string {
  const compact: PersonalRevealPayload = {
    g: payload.g,
    r: payload.r,
    ...(payload.t ? { t: payload.t } : {}),
    ...(payload.b ? { b: payload.b } : {}),
    ...(payload.d ? { d: payload.d } : {}),
    ...(payload.n ? { n: payload.n } : {}),
  };
  return obfuscateJson(compact);
}

function sanitizeUrlToken(token: string): string {
  return token.trim().replace(/[.,;:!?)\]}]+$/g, '');
}

export function decodePersonalToken(token: string): PersonalRevealPayload | null {
  const decoded = deobfuscateJson<PersonalRevealPayload>(sanitizeUrlToken(token));
  if (!decoded || typeof decoded.g !== 'string' || typeof decoded.r !== 'string') {
    return null;
  }
  if (!decoded.g.trim() || !decoded.r.trim()) return null;
  return decoded;
}

export function encodeGroupToken(payload: GroupRevealPayload): string {
  const compact: GroupRevealPayload = {
    ...(payload.t ? { t: payload.t } : {}),
    ...(payload.b ? { b: payload.b } : {}),
    ...(payload.d ? { d: payload.d } : {}),
    ...(payload.n ? { n: payload.n } : {}),
    p: payload.p,
  };
  return obfuscateJson(compact);
}

export function decodeGroupToken(token: string): GroupRevealPayload | null {
  const decoded = deobfuscateJson<GroupRevealPayload>(sanitizeUrlToken(token));
  if (!decoded || !Array.isArray(decoded.p) || decoded.p.length < 2) {
    return null;
  }
  const validPairs = decoded.p.every(
    (pair) =>
      Array.isArray(pair) &&
      pair.length === 2 &&
      typeof pair[0] === 'string' &&
      typeof pair[1] === 'string' &&
      pair[0].trim().length > 0 &&
      pair[1].trim().length > 0
  );
  if (!validPairs) return null;
  return decoded;
}

export function generateAssignments(
  participants: Participant[],
  exclusions: ExclusionPair[],
  event: EventDetails,
  forcedAssignments: ForcedAssignment[] = []
): { draw?: DrawRecord; error?: string } {
  if (participants.length < 3) {
    return { error: 'Necesitás al menos 3 participantes para hacer el sorteo.' };
  }

  const byId = new Map(participants.map((p) => [p.id, p]));

  // Build forbidden set: "giverId->receiverId"
  const forbidden = new Set<string>();
  for (const p of participants) {
    forbidden.add(`${p.id}->${p.id}`);
  }
  for (const ex of exclusions) {
    if (!byId.has(ex.fromId) || !byId.has(ex.toId)) continue;
    forbidden.add(`${ex.fromId}->${ex.toId}`);
    if (ex.bidirectional) {
      forbidden.add(`${ex.toId}->${ex.fromId}`);
    }
  }

  // Validate and pre-assign forced assignments ("le toca sí o sí")
  const matched = new Map<string, Participant>();
  const usedReceivers = new Set<string>();

  for (const forced of forcedAssignments) {
    const giver = byId.get(forced.fromId);
    const receiver = byId.get(forced.toId);
    if (!giver || !receiver) continue;

    if (giver.id === receiver.id) {
      return {
        error: `No podés asignar a ${giver.name} consigo mismo/a.`,
      };
    }
    if (matched.has(giver.id)) {
      return {
        error: `${giver.name} tiene más de una asignación fija configurada.`,
      };
    }
    if (usedReceivers.has(receiver.id)) {
      return {
        error: `${receiver.name} fue asignado/a como destino fijo a más de una persona.`,
      };
    }
    if (forbidden.has(`${giver.id}->${receiver.id}`)) {
      return {
        error: `Conflicto: ${giver.name} tiene una asignación fija hacia ${receiver.name}, pero también está restringido.`,
      };
    }

    matched.set(giver.id, receiver);
    usedReceivers.add(receiver.id);
  }

  const remainingGivers = participants.filter((p) => !matched.has(p.id));
  const remainingReceivers = participants.filter((p) => !usedReceivers.has(p.id));

  // Build candidate map sorted by most-constrained giver first for fast backtracking
  const candidatesByGiver = new Map<string, Participant[]>();
  for (const giver of remainingGivers) {
    const allowed = remainingReceivers.filter(
      (rec) => !forbidden.has(`${giver.id}->${rec.id}`)
    );
    if (allowed.length === 0) {
      return {
        error: `${giver.name} no tiene a nadie disponible para regalar por las reglas actuales. Revisá las condiciones.`,
      };
    }
    candidatesByGiver.set(giver.id, shuffleArray(allowed));
  }

  const orderedGivers = [...remainingGivers].sort((a, b) => {
    const lenA = candidatesByGiver.get(a.id)?.length ?? 0;
    const lenB = candidatesByGiver.get(b.id)?.length ?? 0;
    if (lenA !== lenB) return lenA - lenB;
    return getRandomInt(3) - 1;
  });

  function backtrack(index: number): boolean {
    if (index === orderedGivers.length) return true;
    const giver = orderedGivers[index];
    const candidates = candidatesByGiver.get(giver.id) ?? [];

    for (const candidate of candidates) {
      if (usedReceivers.has(candidate.id)) continue;
      usedReceivers.add(candidate.id);
      matched.set(giver.id, candidate);
      if (backtrack(index + 1)) {
        return true;
      }
      matched.delete(giver.id);
      usedReceivers.delete(candidate.id);
    }
    return false;
  }

  const solved = backtrack(0);
  if (!solved) {
    return {
      error:
        'No se encontró una combinación posible con esas condiciones. Probá quitar alguna restricción o asignación fija.',
    };
  }

  const cleanEvent: EventDetails = {
    title: event.title.trim() || 'Amigo Invisible de Navidad',
    budget: event.budget.trim(),
    date: event.date.trim(),
    note: event.note.trim(),
  };

  const assignments: DrawAssignment[] = participants.map((giver) => {
    const receiver = matched.get(giver.id)!;
    const personalToken = encodePersonalToken({
      g: giver.name,
      r: receiver.name,
      t: cleanEvent.title,
      b: cleanEvent.budget || undefined,
      d: cleanEvent.date || undefined,
      n: cleanEvent.note || undefined,
    });

    return {
      giverId: giver.id,
      giverName: giver.name,
      giverPhone: giver.phone?.trim() || undefined,
      receiverName: receiver.name,
      personalToken,
      sent: false,
    };
  });

  const groupToken = encodeGroupToken({
    t: cleanEvent.title,
    b: cleanEvent.budget || undefined,
    d: cleanEvent.date || undefined,
    n: cleanEvent.note || undefined,
    p: assignments.map((a) => [a.giverName, a.receiverName]),
  });

  return {
    draw: {
      id: `draw_${Date.now()}`,
      createdAt: new Date().toISOString(),
      event: cleanEvent,
      assignments,
      groupToken,
    },
  };
}

export function isPrivatePreviewUrl(url?: string): boolean {
  try {
    const target = url || (typeof window !== 'undefined' ? window.location.href : '');
    if (!target) return false;
    const parsed = new URL(target);
    return (
      parsed.hostname.startsWith('ais-dev-') ||
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1'
    );
  } catch {
    return false;
  }
}

export function normalizePublicBaseUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return null;
  }
}

export function getAppBaseUrl(customBaseUrl?: string): string {
  if (customBaseUrl) {
    const normalized = normalizePublicBaseUrl(customBaseUrl);
    if (normalized) return normalized;
  }
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${window.location.pathname}`;
}

export function buildPersonalRevealUrl(token: string, customBaseUrl?: string): string {
  return `${getAppBaseUrl(customBaseUrl)}?s=${encodeURIComponent(token)}`;
}

export function buildGroupRevealUrl(token: string, customBaseUrl?: string): string {
  return `${getAppBaseUrl(customBaseUrl)}?g=${encodeURIComponent(token)}`;
}

export function buildPersonalShareText(
  assignment: DrawAssignment,
  event: EventDetails,
  customBaseUrl?: string
): string {
  const url = buildPersonalRevealUrl(assignment.personalToken, customBaseUrl);
  const details: string[] = [];
  if (event.date) details.push(`Fecha: ${event.date}`);
  if (event.budget) details.push(`Presupuesto: ${event.budget}`);
  const detailsLine = details.length > 0 ? `\n${details.join(' · ')}\n` : '\n';

  return `Hola ${assignment.giverName}! Ya hicimos el sorteo de ${event.title}.${detailsLine}\nEntrá a este link y apretá el botón para descubrir a quién te toca regalarle:\n\n${url}`;
}

export function buildGroupShareText(
  groupToken: string,
  event: EventDetails,
  customBaseUrl?: string
): string {
  const url = buildGroupRevealUrl(groupToken, customBaseUrl);
  const details: string[] = [];
  if (event.date) details.push(`Fecha: ${event.date}`);
  if (event.budget) details.push(`Presupuesto: ${event.budget}`);
  const detailsLine = details.length > 0 ? `\n${details.join(' · ')}\n` : '\n';

  return `Ya hicimos el sorteo de ${event.title}!${detailsLine}\nEntrá al link, elegí tu nombre y apretá el botón para descubrir a tu Amigo Invisible:\n\n${url}`;
}

export function buildDirectSpoilerShareText(
  assignment: DrawAssignment,
  event: EventDetails
): string {
  const details: string[] = [];
  if (event.date) details.push(`Fecha: ${event.date}`);
  if (event.budget) details.push(`Presupuesto: ${event.budget}`);
  if (event.note) details.push(event.note);
  const detailsBlock = details.length > 0 ? `\n${details.join(' · ')}` : '';

  // Braille blank (U+2800) lines are preserved by WhatsApp and trigger "Leer más",
  // while trailing blank lines keep the name scrolled out of the organizer's input box.
  const topSpacer = Array(20).fill('\u2800').join('\n');
  const bottomSpacer = Array(16).fill('\u2800').join('\n');

  return [
    `Hola ${assignment.giverName}! Ya hicimos el sorteo de ${event.title}.${detailsBlock}`,
    '',
    'Tocá "Leer más" (o bajá en este mensaje) cuando nadie esté mirando para descubrir a tu Amigo Invisible:',
    topSpacer,
    `Te toca regalarle a: *${assignment.receiverName}*`,
    bottomSpacer,
    'Guardá el secreto hasta Navidad.',
  ].join('\n');
}

function sanitizePhoneForWhatsApp(phone?: string): string {
  if (!phone) return '';
  return phone.replace(/[^\d]/g, '');
}

export function buildWhatsAppUrl(message: string, phone?: string): string {
  const cleanDigits = sanitizePhoneForWhatsApp(phone);
  const encodedText = encodeURIComponent(message);
  if (cleanDigits.length >= 7) {
    return `https://wa.me/${cleanDigits}?text=${encodedText}`;
  }
  return `https://api.whatsapp.com/send?text=${encodedText}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function playRevealChime(): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6 warm festive arpeggio
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.085);

      gain.gain.setValueAtTime(0.001, now + idx * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.1, now + idx * 0.085 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.085);
      osc.stop(now + idx * 0.085 + 0.48);
    });
  } catch {
    // Silent fallback if audio blocked
  }
}

export function playShuffleTone(): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {
    // Silent fallback
  }
}
