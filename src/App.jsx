import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { lookupRoomState, startRoomSync, watchRoomStatus, normalizeRoomCode } from './services/realtimeSync.js';
import { translateSyncedLyrics, translatePlainLyrics, SUPPORTED_LANGUAGES } from './services/translateService.js';
import { RELEASE_NOTES, LATEST_RELEASE_VERSION, NEWS_STORAGE_KEY } from './data/releaseNotes.js';
import {
  Play,
  Pause,
  SkipForward,
  Volume2,
  VolumeX,
  Plus,
  Search,
  Users,
  Lock,
  Share2,
  ThumbsUp,
  Crown,
  LogOut,
  Check,
  Sparkles,
  Disc3,
  AlertCircle,
  Mic2,
  ListMusic,
  Trash2,
  MessageCircle,
  Send,
  RefreshCw,
  Download,
  Bell,
  BellOff,
  BellRing,
  Languages,
  Radio,
  ImagePlus,
  X,
  Pencil,
  ThumbsDown,
  Timer,
  RotateCcw,
  ChevronDown,
  Sun,
  Moon
} from 'lucide-react';

// Ícone Oficial Customizado da Aplicação "Party Together"
function PartyTogetherLogo({ className = 'w-10 h-10', iconSize = 'w-6 h-6' }) {
  return (
    <div
      className={`${className} rounded-2xl bg-gradient-to-br from-red-600 via-rose-600 to-amber-500 flex items-center justify-center shadow-lg shadow-red-600/30 border border-white/15 shrink-0 select-none`}
    >
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
      >
        {/* Ondas de sincronia */}
        <path
          d="M7 12C4.5 15.5 4.5 20.5 7 24"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="M29 12C31.5 15.5 31.5 20.5 29 24"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* Vinil / Nota Musical Dupla */}
        <circle cx="14" cy="22" r="3.5" fill="white" />
        <circle cx="23" cy="20" r="3.5" fill="white" />
        <path
          d="M17.5 22V11L26.5 9V20"
          stroke="white"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

// Capas de álbuns populares/icônicos para o Mosaico de Fundo estilo Netflix / Spotify
const ALBUM_MOSAIC_COVERS = [
  'https://i.ytimg.com/vi/4NRXx6U8ABQ/hqdefault.jpg',
  'https://i.ytimg.com/vi/fJ9rUzIMcZQ/hqdefault.jpg',
  'https://i.ytimg.com/vi/JGwWNGJdvx8/hqdefault.jpg',
  'https://i.ytimg.com/vi/OPf0YbXqDm0/hqdefault.jpg',
  'https://i.ytimg.com/vi/kJQP7kiw5Fk/hqdefault.jpg',
  'https://i.ytimg.com/vi/09R8_2nJtjg/hqdefault.jpg',
  'https://i.ytimg.com/vi/YQHsXMglC9A/hqdefault.jpg',
  'https://i.ytimg.com/vi/RgKAFK5djSk/hqdefault.jpg',
  'https://i.ytimg.com/vi/60ItHLz5WEA/hqdefault.jpg',
  'https://i.ytimg.com/vi/lp-EO5I60KA/hqdefault.jpg',
  'https://i.ytimg.com/vi/SlPhMPnQ58k/hqdefault.jpg',
  'https://i.ytimg.com/vi/bo_efYhYU2A/hqdefault.jpg',
  'https://i.ytimg.com/vi/DyDfgMOUjCI/hqdefault.jpg',
  'https://i.ytimg.com/vi/TUVcZfQe-Kw/hqdefault.jpg',
  'https://i.ytimg.com/vi/gNi_6U5Pm_o/hqdefault.jpg',
  'https://i.ytimg.com/vi/H5v3kku4y6Q/hqdefault.jpg',
  'https://i.ytimg.com/vi/G7KNmW9a75Y/hqdefault.jpg',
  'https://i.ytimg.com/vi/b1kbLwvqugk/hqdefault.jpg',
  'https://i.ytimg.com/vi/kffacxfA7G4/hqdefault.jpg',
  'https://i.ytimg.com/vi/CevxZvSJLk8/hqdefault.jpg',
  'https://i.ytimg.com/vi/e-ORhEE9VVg/hqdefault.jpg',
  'https://i.ytimg.com/vi/nfWlot6h_JM/hqdefault.jpg',
  'https://i.ytimg.com/vi/7wtfhZwyrcc/hqdefault.jpg',
  'https://i.ytimg.com/vi/hT_nvWreIhg/hqdefault.jpg'
];

// Sementes para gerar avatares fofos aleatórios (DiceBear Fun Emoji / Adventurer / Thumbs)
const CUTE_AVATAR_STYLES = ['fun-emoji', 'bottts-neutral', 'thumbs', 'adventurer-neutral'];
function getRandomCuteAvatar(seed) {
  const style = CUTE_AVATAR_STYLES[Math.floor(Math.random() * CUTE_AVATAR_STYLES.length)];
  return `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}&backgroundColor=ffdfbf,ffd5dc,c0aede,b6e3f4,d1d4f9`;
}

const MAX_CHAT_MESSAGES = 50;
const MAX_CHAT_CHARACTERS = 300;
const MAX_AVATAR_FILE_BYTES = 5 * 1024 * 1024;
const MAX_AVATAR_DATA_LENGTH = 12000;
const MAX_GIF_AVATAR_FILE_BYTES = 180 * 1024;
const MAX_GIF_AVATAR_DATA_LENGTH = 250000;
const PRESENCE_HEARTBEAT_MS = 15000;
const PRESENCE_TIMEOUT_MS = 45000;
const CHAT_REACTIONS = ['👍', '❤️', '😂', '🔥', '🎉', '👏', '🎵'];
const PARTY_EFFECT_TYPES = [
  { id: 'balloons', emoji: '🎈', label: 'Balões', verb: 'soltou balões na festa!' },
  { id: 'fireworks', emoji: '🎆', label: 'Fogos', verb: 'soltou fogos de artifício!' },
  { id: 'confetti', emoji: '🎊', label: 'Confete', verb: 'jogou confetes na pista!' },
  { id: 'party_items', emoji: '🪩', label: 'Festa', verb: 'animou a pista com itens de festa!' }
];
const PARTY_SCORE_POINTS = {
  ADD_TRACK: 5,
  CHAT_MESSAGE: 2,
  VOTE_TRACK: 2,
  VOTE_SKIP: 1,
  CREATE_POLL: 3,
  VOTE_POLL: 2,
  PARTY_EFFECT: 2
};

const PARTY_SCORE_RESET_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 horas

function getRoomCoordinatorId(room) {
  if (!room) return null;
  const members = room.members || [];
  if (room.hostId && members.some((member) => member.id === room.hostId)) {
    return room.hostId;
  }
  if (members.length === 0) return room.hostId || null;
  const sorted = [...members].sort((a, b) => {
    const timeDiff = (Number(a.joinedAt) || 0) - (Number(b.joinedAt) || 0);
    if (timeDiff !== 0) return timeDiff;
    return String(a.id || '').localeCompare(String(b.id || ''));
  });
  return sorted[0]?.id || room.hostId || null;
}

function getPartyScoresResetAt(room, now = Date.now()) {
  const resetAt = Number(room?.partyScoresResetAt);
  if (Number.isFinite(resetAt) && resetAt > 0) return resetAt;
  const createdAt = Number(room?.createdAt);
  if (Number.isFinite(createdAt) && createdAt > 0) return createdAt;
  return now;
}

function isPartyScoreCycleExpired(room, now = Date.now()) {
  if (!room) return false;
  const resetAt = Number(room.partyScoresResetAt) || Number(room.createdAt) || 0;
  if (!resetAt) return false;
  return now - resetAt >= PARTY_SCORE_RESET_INTERVAL_MS;
}

function pruneExpiredPartyScores(room, now = Date.now()) {
  if (!room) return { partyScores: {}, partyScoresResetAt: now, cycleExpired: false, wasReset: false };
  const prevScores = room.partyScores || {};
  const hasAnyScore = Object.keys(prevScores).length > 0;

  if (room.closedAt) {
    return {
      partyScores: {},
      partyScoresResetAt: now,
      cycleExpired: false,
      wasReset: hasAnyScore
    };
  }

  if (isPartyScoreCycleExpired(room, now)) {
    return {
      partyScores: {},
      partyScoresResetAt: now,
      cycleExpired: true,
      wasReset: hasAnyScore
    };
  }

  const activeMemberIds = Array.isArray(room.members)
    ? new Set(room.members.map((member) => member?.id).filter(Boolean))
    : null;

  let changed = false;
  const nextScores = {};
  for (const [id, entry] of Object.entries(prevScores)) {
    if (activeMemberIds && !activeMemberIds.has(id)) {
      changed = true;
      continue;
    }
    const startedAt = Number(entry?.startedAt) || 0;
    if (startedAt > 0 && now - startedAt >= PARTY_SCORE_RESET_INTERVAL_MS) {
      changed = true;
      continue;
    }
    nextScores[id] = entry;
  }

  return {
    partyScores: changed ? nextScores : prevScores,
    partyScoresResetAt: getPartyScoresResetAt(room, now),
    cycleExpired: false,
    wasReset: changed
  };
}

function getActivePartyScore(room, targetUserId, now = Date.now()) {
  if (!room || !targetUserId || room.closedAt) return 0;
  if (Array.isArray(room.members) && !room.members.some((member) => member?.id === targetUserId)) return 0;
  if (isPartyScoreCycleExpired(room, now)) return 0;
  const entry = room.partyScores?.[targetUserId];
  if (!entry) return 0;
  const startedAt = Number(entry.startedAt) || 0;
  if (startedAt > 0 && now - startedAt >= PARTY_SCORE_RESET_INTERVAL_MS) return 0;
  return Number(entry.score) || 0;
}

function incrementPartyScore(room, targetUserId, points, category = 'other') {
  const now = Date.now();
  const { partyScores: prevScores } = pruneExpiredPartyScores(room, now);
  if (!room || !targetUserId || targetUserId === 'system' || !points) {
    return prevScores;
  }
  const current = prevScores[targetUserId] || { score: 0, messages: 0, tracks: 0, votes: 0, celebrations: 0, startedAt: now };
  return {
    ...prevScores,
    [targetUserId]: {
      ...current,
      startedAt: Number(current.startedAt) || now,
      score: (Number(current.score) || 0) + points,
      [category]: (Number(current[category]) || 0) + 1
    }
  };
}

function resetPartyScores(partyScores = {}, userIds = []) {
  const idsToReset = Array.isArray(userIds) ? userIds.filter(Boolean) : [userIds].filter(Boolean);
  if (!idsToReset.length || !partyScores) return partyScores || {};
  const nextScores = { ...partyScores };
  let changed = false;
  for (const id of idsToReset) {
    if (id in nextScores) {
      delete nextScores[id];
      changed = true;
    }
  }
  return changed ? nextScores : partyScores;
}

function getPartyRanking(room) {
  if (!room) return [];
  const now = Date.now();
  const { partyScores: scores } = pruneExpiredPartyScores(room, now);
  const members = room.members || [];
  return members
    .map((member) => {
      const entry = scores[member.id];
      const score = Number(entry?.score) || 0;
      return { ...member, score, stats: entry };
    })
    .filter((member) => member.score > 0)
    .sort((a, b) => b.score - a.score);
}

function getPartyKing(room) {
  return getPartyRanking(room)[0] || null;
}

function buildNewPartyKingMessage(nextKing, ranking = []) {
  const medals = ['🥇', '🥈', '🥉'];
  const rankingLines = ranking.map((member, index) => {
    const positionLabel = `${index + 1}º`;
    const prefix = medals[index] ? `${medals[index]} ` : '';
    return `${prefix}${positionLabel} ${member.name} (${member.score} pts)`;
  });
  const lines = [
    `👑 ${nextKing.name} se tornou o novo Rei da Party!`,
    ...(rankingLines.length > 0 ? ['🏆 Posição dos membros colocados:', ...rankingLines] : [])
  ];
  return {
    id: `sys_king_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    senderId: 'system',
    senderName: 'Party Together',
    type: 'text',
    text: lines.join('\n'),
    createdAt: Date.now()
  };
}
const CHAT_COLOR_PALETTE = [
  '#ff6b6b', '#ff9f43', '#feca57', '#1dd1a1', '#00d2d3', '#54a0ff', '#5f27cd', '#ff6bcb',
  '#c8d96f', '#48dbfb', '#ee5253', '#a55eea', '#26de81', '#fd9644', '#2bcbba', '#778beb'
];

function getAvailableChatColor(members = []) {
  const used = new Set(members.map((member) => member.color).filter(Boolean));
  const available = CHAT_COLOR_PALETTE.find((color) => !used.has(color));
  if (available) return available;
  for (let hue = 0; hue < 360; hue += 1) {
    const color = `hsl(${hue} 78% 66%)`;
    if (!used.has(color)) return color;
  }
  return '#ffffff';
}

function getUserColor(userId = '') {
  let hash = 0;
  for (let i = 0; i < userId.length; i += 1) hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  return `hsl(${hash % 360} 78% 66%)`;
}

function playChatMessageChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    
    // Suave e moderno som "pop/chime" de notificação de mensagem (duas notas)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(659.25, now); // E5
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.exponentialRampToValueAtTime(0.2, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.16);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.08); // A5
    gain2.gain.setValueAtTime(0.001, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.25, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.3);

    setTimeout(() => {
      try { ctx.close(); } catch {}
    }, 400);
  } catch {}
}

function playChatMentionChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Alerta sonoro exclusivo para marcações (@usuário): arpejo brilhante em 3 notas + brilho final
    const notes = [
      { freq: 880, delay: 0, duration: 0.14, type: 'triangle', peak: 0.24 },       // A5
      { freq: 1108.73, delay: 0.09, duration: 0.16, type: 'triangle', peak: 0.26 }, // C#6
      { freq: 1318.51, delay: 0.18, duration: 0.34, type: 'sine', peak: 0.3 },      // E6
      { freq: 1760, delay: 0.22, duration: 0.28, type: 'sine', peak: 0.14 }         // A6 (shimmer)
    ];

    notes.forEach(({ freq, delay, duration, type, peak }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + delay;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    });

    setTimeout(() => {
      try { ctx.close(); } catch {}
    }, 700);
  } catch {}
}

function extractMentionsFromText(text, members = []) {
  if (!text || !Array.isArray(members) || members.length === 0) return [];
  const lowerText = String(text).toLowerCase();
  const mentioned = [];
  const seenIds = new Set();

  for (const member of members) {
    const cleanName = String(member?.name || '').trim();
    if (!cleanName || !member?.id || seenIds.has(member.id)) continue;
    const token = `@${cleanName.toLowerCase()}`;
    let searchFrom = 0;
    while (searchFrom < lowerText.length) {
      const idx = lowerText.indexOf(token, searchFrom);
      if (idx === -1) break;
      const charBefore = idx === 0 ? ' ' : lowerText[idx - 1];
      const charAfter = idx + token.length >= lowerText.length ? ' ' : lowerText[idx + token.length];
      const validBefore = /[\s([{"'.,!?;:]/.test(charBefore);
      const validAfter = /[\s.,!?;:)\]}"']/.test(charAfter);
      if (validBefore && validAfter) {
        seenIds.add(member.id);
        mentioned.push({ id: member.id, name: cleanName });
        break;
      }
      searchFrom = idx + token.length;
    }
  }
  return mentioned;
}

function isMessageMentioningUser(message, targetUserId, targetUsername = '') {
  if (!message || !targetUserId || message.senderId === targetUserId) return false;
  if (Array.isArray(message.mentions) && message.mentions.some((m) => m.id === targetUserId)) {
    return true;
  }
  const cleanName = String(targetUsername || '').trim();
  if (!cleanName || !message.text) return false;
  return extractMentionsFromText(message.text, [{ id: targetUserId, name: cleanName }]).length > 0;
}

function renderTextWithMentions(text, mentions = [], currentUserId = '') {
  const source = String(text || '');
  if (!source) return source;
  const namesToMatch = Array.isArray(mentions)
    ? mentions.map((m) => String(m?.name || '').trim()).filter(Boolean)
    : [];
  if (namesToMatch.length === 0) return source;

  const escaped = namesToMatch
    .sort((a, b) => b.length - a.length)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(@(?:${escaped.join('|')}))(?=$|[\\s.,!?;:)\\]}"'])`, 'gi');
  const parts = source.split(regex);
  if (parts.length <= 1) return source;

  const mentionsByLowerName = new Map(
    mentions.map((m) => [String(m.name || '').trim().toLowerCase(), m.id])
  );

  return parts.map((part, idx) => {
    if (part.startsWith('@')) {
      const targetId = mentionsByLowerName.get(part.slice(1).toLowerCase());
      if (targetId) {
        const isSelfMention = targetId === currentUserId;
        return (
          <span
            key={idx}
            className={`inline-block rounded px-1 py-0.2 font-bold ${
              isSelfMention
                ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                : 'bg-zinc-800/90 text-amber-300 border border-zinc-700/80'
            }`}
          >
            {part}
          </span>
        );
      }
    }
    return part;
  });
}

function playPartyActiveChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Tríade ascendente alegre (C5 -> E5 -> G5) para alertar que a party está ativa
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.08;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.18, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.32);
    });

    setTimeout(() => {
      try { ctx.close(); } catch {}
    }, 800);
  } catch {}
}

function ensureMemberChatColors(room) {
  if (!room) return room;
  const usedColors = new Set();
  const members = (room.members || []).map((member) => {
    const color = member.color && !usedColors.has(member.color) ? member.color : getAvailableChatColor([...usedColors].map((usedColor) => ({ color: usedColor })));
    usedColors.add(color);
    return member.color === color ? member : { ...member, color };
  });
  const colorsById = new Map(members.map((member) => [member.id, member.color]));
  const chat = (room.chat || []).slice(-MAX_CHAT_MESSAGES).map((message) => {
    const tenorGif = message.type === 'gif' ? normalizeTenorGifUrl(message.gifUrl || '') : null;
    const normalized = {
      type: message.type === 'gif' && tenorGif ? 'gif' : 'text',
      text: message.senderId === 'system'
        ? String(message.text || '')
        : String(message.text || '').slice(0, MAX_CHAT_CHARACTERS),
      gifKind: tenorGif?.kind,
      gifUrl: tenorGif?.url,
      color: colorsById.get(message.senderId) || message.color || getUserColor(message.senderId),
      editedAt: message.editedAt || undefined
    };
    return Object.keys(normalized).every((key) => message[key] === normalized[key]) ? message : { ...message, ...normalized };
  });
  return { ...room, members, chat };
}

const BALLOON_COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#a855f7', '#ec4899', '#06b6d4', '#f97316'];
const CONFETTI_COLORS = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#c084fc', '#fb7185', '#fb923c', '#ffffff'];
const PARTY_FLOATING_ITEMS = ['🪩', '🎉', '🥳', '🎸', '🥂', '⭐', '🔥', '🎶', '💃', '🕺', '🎺', '✨'];

function buildPartyEffectParticles(effectType, seedBase) {
  let seed = seedBase % 2147483647;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (effectType === 'balloons') {
    return Array.from({ length: 18 }, (_, i) => ({
      id: `b_${i}`,
      left: 4 + rand() * 90,
      color: BALLOON_COLORS[i % BALLOON_COLORS.length],
      size: 36 + Math.round(rand() * 18),
      delay: Number((rand() * 1.1).toFixed(2)),
      dur: Number((3.4 + rand() * 1.4).toFixed(2)),
      sway: Math.round((rand() - 0.5) * 90)
    }));
  }

  if (effectType === 'fireworks') {
    const bursts = Array.from({ length: 5 }, (_, b) => {
      const cx = 16 + rand() * 68;
      const cy = 14 + rand() * 44;
      const burstDelay = Number((b * 0.42 + rand() * 0.25).toFixed(2));
      const baseColor = CONFETTI_COLORS[b % CONFETTI_COLORS.length];
      const sparks = Array.from({ length: 16 }, (_, s) => {
        const angle = (Math.PI * 2 * s) / 16 + (rand() - 0.5) * 0.25;
        const dist = 55 + rand() * 75;
        return {
          id: `s_${b}_${s}`,
          tx: Math.round(Math.cos(angle) * dist),
          ty: Math.round(Math.sin(angle) * dist),
          color: s % 3 === 0 ? '#ffffff' : CONFETTI_COLORS[(b + s) % CONFETTI_COLORS.length],
          dur: Number((0.95 + rand() * 0.55).toFixed(2))
        };
      });
      return { id: `fw_${b}`, cx, cy, delay: burstDelay, baseColor, sparks };
    });
    return bursts;
  }

  if (effectType === 'confetti') {
    return Array.from({ length: 42 }, (_, i) => ({
      id: `c_${i}`,
      left: 2 + rand() * 96,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      w: 7 + Math.round(rand() * 6),
      h: 10 + Math.round(rand() * 9),
      delay: Number((rand() * 0.9).toFixed(2)),
      dur: Number((2.6 + rand() * 1.6).toFixed(2)),
      drift: Math.round((rand() - 0.5) * 140),
      spin: Math.round((rand() > 0.5 ? 1 : -1) * (360 + rand() * 540))
    }));
  }

  return Array.from({ length: 20 }, (_, i) => ({
    id: `p_${i}`,
    left: 4 + rand() * 92,
    emoji: PARTY_FLOATING_ITEMS[i % PARTY_FLOATING_ITEMS.length],
    size: 26 + Math.round(rand() * 20),
    delay: Number((rand() * 1.1).toFixed(2)),
    dur: Number((3.0 + rand() * 1.4).toFixed(2)),
    sway: Math.round((rand() - 0.5) * 100),
    spin: Math.round((rand() - 0.5) * 50)
  }));
}

const PartyEffectsOverlay = React.memo(function PartyEffectsOverlay({ effects }) {
  if (!effects || effects.length === 0) return null;
  const latestEffect = effects[effects.length - 1];
  const latestMeta = PARTY_EFFECT_TYPES.find((item) => item.id === latestEffect.type) || PARTY_EFFECT_TYPES[0];

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden select-none" aria-hidden="true">
      {latestEffect && (
        <div
          key={`toast_${latestEffect.id}`}
          className="party-effect-toast fixed top-20 left-1/2 z-[95] flex items-center gap-2 rounded-full border border-amber-400/50 bg-zinc-950/90 px-4 py-2 text-xs font-bold text-white shadow-2xl backdrop-blur-md"
        >
          <span className="text-base">{latestMeta.emoji}</span>
          <span>
            <strong className="text-amber-300">{latestEffect.senderName}</strong> {latestMeta.verb}
          </span>
        </div>
      )}

      {effects.map((effect) => {
        if (effect.type === 'balloons') {
          return (
            <div key={effect.id} className="absolute inset-0">
              {effect.particles.map((p) => (
                <div
                  key={p.id}
                  className="party-balloon absolute bottom-0"
                  style={{
                    left: `${p.left}%`,
                    '--delay': `${p.delay}s`,
                    '--dur': `${p.dur}s`,
                    '--sway': `${p.sway}px`
                  }}
                >
                  <svg width={p.size} height={Math.round(p.size * 1.45)} viewBox="0 0 40 58" fill="none">
                    <ellipse cx="20" cy="20" rx="16" ry="19" fill={p.color} fillOpacity="0.92" />
                    <ellipse cx="14" cy="13" rx="4" ry="7" fill="white" fillOpacity="0.32" transform="rotate(-18 14 13)" />
                    <polygon points="17,39 23,39 20,43" fill={p.color} />
                    <path d="M20 43 Q16 49 21 56" stroke="rgba(255,255,255,0.65)" strokeWidth="1.4" fill="none" />
                  </svg>
                </div>
              ))}
            </div>
          );
        }

        if (effect.type === 'fireworks') {
          return (
            <div key={effect.id} className="absolute inset-0">
              {effect.particles.map((burst) => (
                <div
                  key={burst.id}
                  className="absolute"
                  style={{ left: `${burst.cx}%`, top: `${burst.cy}%` }}
                >
                  <div
                    className="party-firework-flash absolute -left-4 -top-4 h-8 w-8 rounded-full blur-sm"
                    style={{ backgroundColor: burst.baseColor, '--delay': `${burst.delay}s` }}
                  />
                  {burst.sparks.map((spark) => (
                    <span
                      key={spark.id}
                      className="party-firework-spark absolute h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: spark.color,
                        boxShadow: `0 0 10px 2px ${spark.color}`,
                        '--tx': `${spark.tx}px`,
                        '--ty': `${spark.ty}px`,
                        '--delay': `${burst.delay}s`,
                        '--dur': `${spark.dur}s`
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          );
        }

        if (effect.type === 'confetti') {
          return (
            <div key={effect.id} className="absolute inset-0">
              {effect.particles.map((p) => (
                <span
                  key={p.id}
                  className="party-confetti absolute top-0 rounded-xs"
                  style={{
                    left: `${p.left}%`,
                    width: `${p.w}px`,
                    height: `${p.h}px`,
                    backgroundColor: p.color,
                    '--delay': `${p.delay}s`,
                    '--dur': `${p.dur}s`,
                    '--drift': `${p.drift}px`,
                    '--spin': `${p.spin}deg`
                  }}
                />
              ))}
            </div>
          );
        }

        return (
          <div key={effect.id} className="absolute inset-0">
            {effect.particles.map((p) => (
              <span
                key={p.id}
                className="party-item-float absolute bottom-0 drop-shadow-lg"
                style={{
                  left: `${p.left}%`,
                  fontSize: `${p.size}px`,
                  '--delay': `${p.delay}s`,
                  '--dur': `${p.dur}s`,
                  '--sway': `${p.sway}px`,
                  '--spin': `${p.spin}deg`
                }}
              >
                {p.emoji}
              </span>
            ))}
          </div>
        );
      })}
    </div>,
    document.body
  );
});

let sharedPresenceAudioCtx = null;
function playMemberPresenceSound(type = 'join') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedPresenceAudioCtx) {
      sharedPresenceAudioCtx = new AudioCtx();
    }
    if (sharedPresenceAudioCtx.state === 'suspended') {
      sharedPresenceAudioCtx.resume().catch(() => {});
    }
    const ctx = sharedPresenceAudioCtx;
    const now = ctx.currentTime;
    const notes = type === 'leave' ? [587.33, 440.0] : [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.2);
    });
  } catch {
    // Ignore audio playback errors when autoplay is restricted
  }
}

const ActivityToastStack = React.memo(function ActivityToastStack({ toasts, onDismiss }) {
  if (!toasts?.length || typeof document === 'undefined') return null;

  const toneStyles = {
    join: 'border-emerald-500/50 bg-zinc-950/95 text-emerald-100',
    leave: 'border-rose-500/50 bg-zinc-950/95 text-rose-100',
    king: 'border-amber-400/60 bg-zinc-950/95 text-amber-100',
    default: 'border-zinc-700/80 bg-zinc-950/95 text-zinc-100'
  };

  return createPortal(
    <div
      className="pointer-events-none fixed top-20 right-4 z-[96] flex max-w-sm flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-right-4 duration-200 ${
            toneStyles[toast.tone] || toneStyles.default
          }`}
        >
          <span className="text-base leading-none shrink-0">{toast.icon || '✨'}</span>
          <span className="flex-1 leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={() => onDismiss?.(toast.id)}
            className="rounded-md p-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
            aria-label="Fechar aviso"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>,
    document.body
  );
});

const ChatMessageBubble = React.memo(function ChatMessageBubble({
  message,
  isAuthor,
  isPartyKing,
  currentUserId,
  currentUsername,
  onMentionUser,
  onEdit,
  onDelete,
  onReact
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(message.text || '');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const isMentionedForMe = isMessageMentioningUser(message, currentUserId, currentUsername);
  const reactionEntries = Object.entries(message.reactions || {}).filter(
    ([, users]) => Array.isArray(users) && users.length > 0
  );

  const handleStartEdit = () => {
    setEditDraft(message.text || '');
    setConfirmingDelete(false);
    setIsEditing(true);
  };

  const handleSaveEdit = (event) => {
    if (event) event.preventDefault();
    const cleaned = editDraft.trim().slice(0, MAX_CHAT_CHARACTERS);
    if (!cleaned) return;
    if (cleaned !== message.text) {
      onEdit?.(message.id, cleaned);
    }
    setIsEditing(false);
  };

  return (
    <div
      className={`group rounded-xl border px-3 py-2.5 transition-colors ${
        isMentionedForMe
          ? 'border-amber-500/60 bg-amber-500/10 ring-1 ring-amber-400/20'
          : 'border-zinc-800 bg-zinc-950/80'
      }`}
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-xs font-bold" style={{ color: message.color }}>
            {message.senderName}
          </span>
          {isPartyKing && (
            <span
              className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-amber-500/50 bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-300"
              title="Rei da Festa"
            >
              <Crown className="h-2.5 w-2.5 text-amber-400" /> Rei
            </span>
          )}
          {isMentionedForMe && (
            <span
              className="inline-flex shrink-0 items-center rounded-full border border-amber-400/50 bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-300"
              title="Você foi marcado nesta mensagem"
            >
              @ você
            </span>
          )}
        </div>
        <div className="relative flex shrink-0 items-center gap-1.5">
          {message.senderId !== 'system' && onReact && (
            <button
              type="button"
              onClick={() => setShowReactionPicker((prev) => !prev)}
              title="Reagir com emoji"
              className="rounded px-1.5 py-0.5 text-xs text-zinc-400 opacity-80 transition hover:bg-zinc-800 hover:text-amber-300 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
              aria-label="Reagir com emoji"
            >
              ☺+
            </button>
          )}
          {showReactionPicker && (
            <div
              className="absolute right-0 top-full z-20 mt-1 flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900/95 px-2 py-1 shadow-2xl backdrop-blur-md"
              onMouseLeave={() => setShowReactionPicker(false)}
            >
              {CHAT_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onReact?.(message.id, emoji);
                    setShowReactionPicker(false);
                  }}
                  className="rounded-full p-1 text-sm transition-transform hover:scale-125 hover:bg-zinc-800 cursor-pointer"
                  aria-label={`Reagir com ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
          {!isAuthor && message.senderId !== 'system' && onMentionUser && (
            <button
              type="button"
              onClick={() => onMentionUser(message.senderName)}
              title={`Marcar ${message.senderName} no chat`}
              className="rounded px-1.5 py-0.5 text-[10px] font-bold text-zinc-400 opacity-80 transition hover:bg-zinc-800 hover:text-amber-300 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
              aria-label={`Marcar ${message.senderName}`}
            >
              @
            </button>
          )}
          {isAuthor && !isEditing && (
            <div className="flex items-center gap-1 opacity-80 transition sm:opacity-0 sm:group-hover:opacity-100">
              {message.type !== 'gif' && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  title="Editar comentário"
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-amber-300 cursor-pointer"
                  aria-label="Editar comentário"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              )}
              {confirmingDelete ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDelete?.(message.id)}
                    className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-red-500 cursor-pointer"
                  >
                    Excluir
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-300 hover:bg-zinc-700 cursor-pointer"
                  >
                    Não
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  title="Excluir comentário"
                  className="rounded p-1 text-zinc-400 hover:bg-red-950/60 hover:text-red-400 cursor-pointer"
                  aria-label="Excluir comentário"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          )}
          {message.editedAt && (
            <span className="text-[10px] italic text-zinc-500">(editado)</span>
          )}
          <time className="shrink-0 text-[10px] text-zinc-600">
            {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </time>
        </div>
      </div>
      {message.type === 'gif' ? (
        message.gifKind === 'image' ? (
          <img
            src={message.gifUrl}
            alt={`GIF enviado por ${message.senderName}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            className="mt-1 h-36 w-44 max-w-full rounded-xl bg-zinc-900 object-contain"
          />
        ) : (
          <a href={message.gifUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs text-red-300 underline">
            Abrir GIF no Tenor
          </a>
        )
      ) : isEditing ? (
        <form onSubmit={handleSaveEdit} className="mt-1 flex items-center gap-1.5">
          <input
            type="text"
            value={editDraft}
            onChange={(event) => setEditDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                setIsEditing(false);
              }
            }}
            maxLength={MAX_CHAT_CHARACTERS}
            autoFocus
            className="min-w-0 flex-1 rounded-lg border border-amber-500/60 bg-zinc-900 px-2.5 py-1 text-xs text-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!editDraft.trim()}
            className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-500 disabled:opacity-40 cursor-pointer"
            title="Salvar edição"
          >
            <Check className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="rounded-lg bg-zinc-800 p-1.5 text-zinc-300 hover:bg-zinc-700 cursor-pointer"
            title="Cancelar edição"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </form>
      ) : (
        <p className="break-words whitespace-pre-wrap text-sm text-zinc-200">
          {renderTextWithMentions(message.text, message.mentions, currentUserId)}
        </p>
      )}
      {reactionEntries.length > 0 && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {reactionEntries.map(([emoji, users]) => {
            const hasReacted = users.some((u) => u.id === currentUserId);
            const names = users.map((u) => u.name || 'Alguém').join(', ');
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => onReact?.(message.id, emoji)}
                title={`${names} reagiu com ${emoji}`}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
                  hasReacted
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                    : 'border-zinc-700/80 bg-zinc-900/90 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800'
                }`}
              >
                <span>{emoji}</span>
                <span className="text-[10px]">{users.length}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});

function TenorGifModal({
  query,
  onQueryChange,
  results,
  isSearching,
  error,
  manualLink,
  onManualLinkChange,
  isSending,
  onChoose,
  onSendLink,
  onClose
}) {
  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <section className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl" role="dialog" aria-modal="true" aria-label="Selecionar GIF do Tenor">
        <div className="flex items-center gap-2 border-b border-zinc-800 p-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-white">Selecionar GIF</h2>
            <p className="text-[10px] text-zinc-500">GIFs do Tenor</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white" aria-label="Fechar seletor de GIFs">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-3">
          <div className="flex items-center gap-2">
            <input
              autoFocus
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              maxLength={80}
              placeholder="Buscar GIFs no Tenor"
              className="min-w-0 flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm focus:border-red-500 focus:outline-none"
            />
            {isSearching && <Disc3 className="h-4 w-4 animate-spin text-red-400" />}
          </div>
        </div>
        <div className="grid max-h-[48vh] grid-cols-2 gap-2 overflow-y-auto px-3 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {results.map((gif) => (
            <button
              key={gif.id}
              type="button"
              disabled={isSending}
              onClick={() => onChoose(gif)}
              title={gif.title}
              className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 hover:border-red-500 disabled:opacity-50"
            >
              <img src={gif.previewUrl} alt={gif.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="h-28 w-full bg-zinc-950 object-contain" />
            </button>
          ))}
          {!isSearching && query.trim().length >= 2 && results.length === 0 && (
            <p className="col-span-2 py-8 text-center text-xs text-zinc-500">Nenhum GIF encontrado.</p>
          )}
          {!query.trim() && <p className="col-span-2 py-8 text-center text-xs text-zinc-500">Digite para buscar e selecione um GIF.</p>}
        </div>
        {error && <p className="px-3 pb-2 text-xs text-red-300">{error}</p>}
        <form onSubmit={(event) => { event.preventDefault(); onSendLink(); }} className="flex gap-2 border-t border-zinc-800 p-3">
          <input
            value={manualLink}
            onChange={(event) => onManualLinkChange(event.target.value)}
            maxLength={2000}
            placeholder="Ou cole um link compartilhado do Tenor"
            className="min-w-0 flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs focus:border-red-500 focus:outline-none"
          />
          <button type="submit" disabled={!manualLink.trim() || isSending} className="rounded-lg bg-zinc-800 px-3 text-xs font-bold text-white disabled:opacity-40">
            {isSending ? '...' : 'Enviar'}
          </button>
        </form>
      </section>
    </div>,
    document.body
  );
}

function AlbumBackdrop({ src, theme = 'dark' }) {
  const latestSrcRef = useRef(src);
  const nextLayerIdRef = useRef(1);
  const [layers, setLayers] = useState(() => src ? [{ id: 0, src, visible: true }] : []);

  useEffect(() => {
    if (src === latestSrcRef.current) return;
    latestSrcRef.current = src;
    if (!src) {
      setLayers([]);
      return;
    }
    const id = nextLayerIdRef.current++;
    setLayers((previous) => [
      ...previous.filter((layer) => layer.visible).slice(-1),
      { id, src, visible: false }
    ]);
  }, [src]);

  const handleImageLoaded = (id, imageSrc) => {
    if (latestSrcRef.current !== imageSrc) {
      setLayers((previous) => previous.filter((layer) => layer.id !== id));
      return;
    }
    setLayers((previous) => previous.map((layer) => ({ ...layer, visible: layer.id === id })));
  };

  if (!layers.length) {
    return (
      <div className={`pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-500 ${
        theme === 'light' ? 'bg-gradient-to-br from-zinc-100 via-zinc-200 to-zinc-50' : 'bg-gradient-to-br from-zinc-950 via-zinc-900 to-black'
      }`}>
        <div className="absolute -top-24 -left-24 w-[45vw] h-[45vw] max-w-[520px] max-h-[520px] rounded-full bg-red-600/12 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-[45vw] h-[45vw] max-w-[520px] max-h-[520px] rounded-full bg-amber-600/12 blur-3xl" />
        <div className={`absolute inset-0 ${theme === 'light' ? 'bg-white/40' : 'bg-zinc-950/70'}`} />
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
      {layers.map((layer) => (
        <div
          key={layer.id}
          className={`absolute inset-0 transition-opacity duration-700 ease-out ${
            layer.visible ? 'opacity-100' : 'opacity-0'
          }`}
          onTransitionEnd={(event) => {
            if (event.propertyName === 'opacity' && !layer.visible) {
              setLayers((previous) => previous.filter((item) => item.id !== layer.id));
            }
          }}
        >
          {/* Preload invisível */}
          <img
            src={layer.src}
            alt=""
            aria-hidden="true"
            fetchPriority="low"
            decoding="async"
            onLoad={() => handleImageLoaded(layer.id, layer.src)}
            onError={() => setLayers((previous) => previous.filter((item) => item.id !== layer.id))}
            className="hidden"
          />

          {/* Camada única estática com blur leve em GPU (evita repaints 60fps e travamentos no navegador) */}
          <div
            className="absolute inset-0 scale-110 bg-cover bg-center blur-2xl brightness-[0.75] saturate-[165%]"
            style={{ backgroundImage: `url(${layer.src})` }}
          />
        </div>
      ))}

      {/* Camada 4: Vinheta e ambient shading para contraste perfeito em Dark e Light Mode */}
      {theme === 'light' ? (
        <>
          <div className="absolute inset-0 bg-radial from-transparent via-white/40 to-white/85 pointer-events-none" />
          <div className="absolute inset-0 bg-white/45 pointer-events-none" />
        </>
      ) : (
        <>
          <div className="absolute inset-0 bg-radial from-transparent via-zinc-950/45 to-zinc-950/85 pointer-events-none" />
          <div className="absolute inset-0 bg-zinc-950/35 pointer-events-none" />
        </>
      )}
    </div>
  );
}

function normalizeTenorGifUrl(rawUrl) {
  try {
    const url = new URL(rawUrl.trim());
    if (url.protocol !== 'https:') return null;
    if (['media.tenor.com', 'media1.tenor.com', 'media.tenor.co', 'media1.tenor.co'].includes(url.hostname) && /\.gif$/i.test(url.pathname)) {
      return { kind: 'image', url: url.href };
    }
    if (url.hostname === 'tenor.com' || url.hostname === 'www.tenor.com') {
      if (/^\/[\w-]+\.gif$/i.test(url.pathname) || /^\/embed\/\d+\/?$/i.test(url.pathname) || /^\/view\/.+-(\d+)\/?$/i.test(url.pathname)) {
        return { kind: 'resolve', url: url.href };
      }
    }
  } catch {}
  return null;
}

function isGifFile(file) {
  return Boolean(file && (file.type === 'image/gif' || /\.gif$/i.test(file.name || '')));
}

function isGifAvatar(value) {
  if (typeof value !== 'string') return false;
  const lower = value.toLowerCase();
  return lower.startsWith('data:image/gif') || /\.gif(\?|#|$)/i.test(lower) || lower.includes('tenor.com') || lower.includes('giphy.com');
}

function isAvatarDataWithinLimit(value) {
  const str = String(value || '');
  if (!str.startsWith('data:image/')) return true;
  if (str.startsWith('data:image/gif')) return str.length <= MAX_GIF_AVATAR_DATA_LENGTH;
  return str.length <= MAX_AVATAR_DATA_LENGTH;
}

function readGifAvatarDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_GIF_AVATAR_FILE_BYTES) {
      return reject(new Error('Para manter o GIF animado fluido na party, o arquivo deve ter até 180 KB.'));
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result.startsWith('data:image/gif')) {
        return reject(new Error('Não foi possível ler este arquivo GIF.'));
      }
      if (result.length > MAX_GIF_AVATAR_DATA_LENGTH) {
        return reject(new Error('O GIF ficou grande demais para sincronizar na party (máx. 180 KB).'));
      }
      resolve(result);
    };
    reader.onerror = () => reject(new Error('Não foi possível abrir este arquivo GIF.'));
    reader.readAsDataURL(file);
  });
}

function compressAvatarImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      try {
        const maxSide = 96;
        const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) return reject(new Error('Não foi possível processar a imagem.'));
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        let result = canvas.toDataURL('image/webp', 0.62);
        if (result.length > MAX_AVATAR_DATA_LENGTH) result = canvas.toDataURL('image/jpeg', 0.55);
        if (result.length > MAX_AVATAR_DATA_LENGTH) {
          const downScale = 72 / Math.max(canvas.width, canvas.height);
          canvas.width = Math.max(1, Math.round(canvas.width * downScale));
          canvas.height = Math.max(1, Math.round(canvas.height * downScale));
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          result = canvas.toDataURL('image/jpeg', 0.45);
        }
        if (result.length > MAX_AVATAR_DATA_LENGTH) return reject(new Error('A imagem ainda ficou grande após a compressão.'));
        resolve(result);
      } catch {
        reject(new Error('Não foi possível processar esta imagem.'));
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Não foi possível abrir este arquivo de imagem.'));
    };
    image.src = objectUrl;
  });
}

function NewsPanel({ onClose, hasUnseenNews = false, isAutoNotification = false }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Novidades da aplicação">
      <div className="w-full max-w-md rounded-2xl border border-zinc-700 bg-zinc-900 p-5 text-white shadow-2xl">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Bell className="h-5 w-5 text-amber-400" />
              <span>Novidades</span>
              {hasUnseenNews && (
                <span className="rounded-full border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Novo
                </span>
              )}
            </h2>
            {isAutoNotification && (
              <p className="mt-1 text-xs text-zinc-400">
                Temos novas atualizações disponíveis em produção! Confira o que mudou:
              </p>
            )}
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer" aria-label="Fechar novidades">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {RELEASE_NOTES.map((release, releaseIndex) => {
            const isLatest = releaseIndex === 0;
            return (
              <div
                key={release.version}
                className={`rounded-xl border p-3.5 ${
                  isLatest
                    ? 'border-amber-500/30 bg-amber-500/5'
                    : 'border-zinc-800 bg-zinc-950/50'
                }`}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-amber-300">
                    {release.title}
                  </span>
                  <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                    {release.date} · v{release.version}
                  </span>
                </div>
                <ul className="space-y-2 text-sm text-zinc-300">
                  {release.highlights.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      • <strong className="text-white">{item.title}:</strong> {item.description}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-2.5 text-sm font-bold text-zinc-950 shadow-md shadow-amber-500/20 transition hover:brightness-110 cursor-pointer"
        >
          Entendi, fechar novidades
        </button>
      </div>
    </div>
  );
}

function InstallHelpPanel({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Como instalar o Party Together">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-700 bg-zinc-900 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Download className="h-5 w-5 text-red-400" /> Instalar / adicionar</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white" aria-label="Fechar instruções"><X className="h-5 w-5" /></button>
        </div>
        <div className="max-h-[65vh] space-y-4 overflow-y-auto text-sm text-zinc-300 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <p>O app requer uma URL pública HTTPS para ser instalado. Se o navegador oferecer o botão de instalação, ele será aberto automaticamente.</p>
          <div><strong className="text-white">Chrome / ChromeOS:</strong> menu ⋮ → “Instalar página como app”. No ChromeOS, o app instalado aparece no launcher e pode ser fixado na prateleira. Para a barra lateral, carregue a extensão da pasta <code>browser-extensions/chrome</code>.</div>
          <div><strong className="text-white">Opera:</strong> use o menu para instalar a página como app. Para a sidebar do Opera, carregue a extensão da pasta <code>browser-extensions/opera</code>.</div>
          <div><strong className="text-white">Samsung Internet:</strong> menu ☰ → “Adicionar página a” → “Tela inicial”. O Samsung Internet não expõe uma API pública de sidebar para sites; extensões móveis dependem do programa de parceiros/Galaxy Store.</div>
          <p className="text-xs text-zinc-500">As extensões Chrome/Opera pedem o endereço HTTPS do app na primeira abertura e o guardam localmente neste navegador.</p>
        </div>
        <button onClick={onClose} className="mt-4 w-full rounded-xl bg-zinc-800 py-2.5 text-sm font-bold hover:bg-zinc-700">Entendi</button>
      </div>
    </div>
  );
}

// Remove tags como Official Video, Lyric Video, Visualizer, etc.
function cleanTrackTitle(rawTitle) {
  if (!rawTitle) return '';
  let title = String(rawTitle).trim();

  // 1. Remove sufixos que vêm após separadores |, //, -, •, :
  title = title.replace(/\s*(?:\||\/\/|•|–|—)\s*(?:official\s*(?:music\s*)?video|official\s*audio|visualizer|audio|lyric\s*video|lyrics|letra|vídeo\s*oficial|clipe\s*oficial|video\s*oficial|audio\s*oficial|4k|hd|hq|live|ao\s*vivo).*$/i, '');

  // 2. Remove tags entre parênteses (...) ou colchetes [...]
  title = title.replace(/\s*[([][^\])]*(?:official\s*(?:music\s*)?video|official\s*audio|official|music\s*video|visualizer|audio|lyric\s*video|lyrics|letra|vídeo\s*oficial|clipe\s*oficial|video\s*oficial|audio\s*oficial|videoclipe|clip\s*oficial|4k|hd|hq|remastered|remasterizado|prod\.|produced\s*by|ft\.|feat\.|ao\s*vivo|live)[^\])]*[)\]]/gi, '');

  // 3. Remove tags soltas no fim do nome
  title = title.replace(/\s+(?:official\s*(?:music\s*)?video|official\s*audio|lyric\s*video|lyrics|letra|visualizer|clipe\s*oficial|video\s*oficial|audio\s*oficial)\s*$/i, '');

  // 4. Limpa pontuação residual
  title = title.replace(/\s*[-–—:|/]\s*$/, '').replace(/\s+/g, ' ').trim();

  return title || rawTitle;
}

function cleanArtistName(rawArtist) {
  if (!rawArtist) return 'Artista Desconhecido';
  let artist = String(rawArtist).trim();
  artist = artist.replace(/\s*-\s*Topic$/i, '');
  artist = artist.replace(/\s*VEVO$/i, '');
  artist = artist.replace(/\s*(?:\||\/\/|•)\s*.*$/i, '');
  return artist.trim() || 'Artista Desconhecido';
}

// Utilitário para extrair ID do YouTube se o usuário colar um link direto
function extractYouTubeId(input) {
  if (!input) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = input.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
}

// Obtém título, artista e miniatura reais de um vídeo do YouTube via oEmbed e fallbacks
async function fetchYouTubeVideoDetails(videoId) {
  if (!videoId) return null;

  // 1. YouTube oEmbed oficial (sem chave de API, com suporte CORS em navegadores)
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    const res = await fetch(oembedUrl);
    if (res.ok) {
      const data = await res.json();
      const rawTitle = String(data.title || '').trim();
      const authorName = String(data.author_name || 'YouTube').trim();

      let title = cleanTrackTitle(rawTitle);
      let artist = cleanArtistName(authorName);

      // Se o título contiver "Artista - Música", separa de forma elegante
      if (rawTitle.includes(' - ')) {
        const parts = rawTitle.split(' - ');
        if (parts.length >= 2 && parts[0].trim() && parts[1].trim()) {
          artist = cleanArtistName(parts[0]);
          title = cleanTrackTitle(parts.slice(1).join(' - '));
        }
      }

      return {
        videoId,
        title: title || `Vídeo ${videoId}`,
        artist: artist || authorName,
        duration: 'YouTube',
        thumbnail: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
      };
    }
  } catch (err) {
    console.warn('[YouTube oEmbed] Falha ao consultar oEmbed:', err);
  }

  // 2. Fallback via busca interna /api/search
  try {
    const apiRes = await fetch(`/api/search?q=${encodeURIComponent(videoId)}`);
    if (apiRes.ok) {
      const results = await apiRes.json();
      if (Array.isArray(results) && results.length > 0) {
        const match = results.find((r) => r.videoId === videoId) || results[0];
        if (match && match.title) {
          return {
            videoId,
            title: cleanTrackTitle(match.title),
            artist: cleanArtistName(match.artist || 'YouTube'),
            duration: match.duration || 'YouTube',
            thumbnail: match.thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
          };
        }
      }
    }
  } catch {}

  // 3. Fallback mínimo
  return {
    videoId,
    title: `Vídeo (${videoId})`,
    artist: 'YouTube',
    duration: 'YouTube',
    thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
  };
}

function createPlaylistItem(track, addedBy, status = 'queued') {
  return {
    ...track,
    id: 'track_' + Math.random().toString(36).substring(2, 10),
    title: cleanTrackTitle(track?.title),
    artist: cleanArtistName(track?.artist),
    addedBy,
    votes: 1,
    status
  };
}

const SKIP_VOTE_DURATION_MS = 30000;

function getMajorityCount(memberCount) {
  const total = Math.max(1, Number(memberCount) || 1);
  return Math.floor(total / 2) + 1;
}

function reconcileSkipVotes(playback, members = []) {
  if (!playback || !playback.videoId) {
    return {
      ...playback,
      skipVoters: [],
      skipTimerEndsAt: null
    };
  }
  const memberIds = new Set((members || []).map((m) => m.id));
  const rawVoters = Array.isArray(playback.skipVoters) ? playback.skipVoters : [];
  const validVoters = Array.from(new Set(rawVoters)).filter((id) => memberIds.size === 0 || memberIds.has(id));
  const majority = getMajorityCount(memberIds.size || 1);
  const hasMajority = validVoters.length >= majority;

  let skipTimerEndsAt = playback.skipTimerEndsAt || null;
  if (hasMajority) {
    if (!skipTimerEndsAt) {
      skipTimerEndsAt = Date.now() + SKIP_VOTE_DURATION_MS;
    }
  } else {
    skipTimerEndsAt = null;
  }

  return {
    ...playback,
    skipVoters: validVoters,
    skipTimerEndsAt
  };
}

function upsertMemberHistory(history = [], member) {
  if (!member || !member.id) return history;
  const cleanName = String(member.name || '').trim();
  const existingIdx = history.findIndex((item) =>
    item.id === member.id ||
    (cleanName && (item.namesHistory || [item.name]).some((n) => n && n.toLowerCase() === cleanName.toLowerCase()))
  );
  if (existingIdx >= 0) {
    const prev = history[existingIdx];
    const mergedNames = Array.from(
      new Set([...(prev.namesHistory || []), prev.name, ...(member.namesHistory || []), cleanName].filter(Boolean))
    );
    const updated = {
      ...prev,
      ...member,
      name: cleanName || prev.name,
      namesHistory: mergedNames,
      color: member.color || prev.color
    };
    return history.map((item, idx) => (idx === existingIdx ? updated : item));
  }
  return [
    ...history,
    {
      id: member.id,
      name: cleanName,
      namesHistory: Array.from(new Set([...(member.namesHistory || []), cleanName].filter(Boolean))),
      avatar: member.avatar,
      color: member.color,
      isHost: Boolean(member.isHost)
    }
  ];
}

function applyUserRenameToRoom(room, targetUserId, newName, previousOldName = '') {
  if (!room || !targetUserId || !newName) return room;
  const cleanNewName = String(newName).trim().slice(0, 32);
  if (!cleanNewName) return room;

  const existingMember = (room.members || []).find((m) => m.id === targetUserId);
  const oldNames = new Set(
    [
      previousOldName,
      existingMember?.name,
      ...(existingMember?.namesHistory || []),
      room.hostId === targetUserId ? room.hostName : ''
    ].filter(Boolean)
  );

  const updatedMembers = (room.members || []).map((m) => {
    if (m.id !== targetUserId) return m;
    const namesHistory = Array.from(new Set([...(m.namesHistory || []), m.name, cleanNewName].filter(Boolean)));
    return {
      ...m,
      name: cleanNewName,
      namesHistory,
      lastSeen: Date.now()
    };
  });

  const targetMember = updatedMembers.find((m) => m.id === targetUserId) || {
    id: targetUserId,
    name: cleanNewName,
    namesHistory: [...oldNames, cleanNewName],
    isHost: room.hostId === targetUserId
  };

  const updatedHistory = upsertMemberHistory(room.memberHistory || [], targetMember);
  const isTargetHost = room.hostId === targetUserId || Boolean(existingMember?.isHost);
  const updatedHostNamesHistory = isTargetHost
    ? Array.from(new Set([...(room.hostNamesHistory || []), room.hostName, cleanNewName].filter(Boolean)))
    : room.hostNamesHistory || (room.hostName ? [room.hostName] : []);

  const matchesUserItem = (item) =>
    item.addedById === targetUserId || (!item.addedById && item.addedBy && oldNames.has(item.addedBy));

  const updatedPlayback = room.playback
    ? {
        ...room.playback,
        addedBy:
          room.playback.addedById === targetUserId ||
          (room.playback.addedBy && oldNames.has(room.playback.addedBy))
            ? cleanNewName
            : room.playback.addedBy
      }
    : room.playback;

  const updatedQueue = (room.queue || []).map((item) =>
    matchesUserItem(item) ? { ...item, addedBy: cleanNewName, addedById: targetUserId } : item
  );

  const updatedPlaylist = (room.playlist || []).map((item) =>
    matchesUserItem(item) ? { ...item, addedBy: cleanNewName, addedById: targetUserId } : item
  );

  const updatedChat = (room.chat || []).map((msg) =>
    msg.senderId === targetUserId ? { ...msg, senderName: cleanNewName } : msg
  );

  return {
    ...room,
    hostName: isTargetHost ? cleanNewName : room.hostName,
    hostNamesHistory: updatedHostNamesHistory,
    members: updatedMembers,
    memberHistory: updatedHistory,
    playback: updatedPlayback,
    queue: updatedQueue,
    playlist: updatedPlaylist,
    chat: updatedChat
  };
}

const INITIAL_PLAYBACK_STATE = {
  videoId: null,
  title: 'Nenhuma música tocando',
  artist: 'Busque uma música ao lado para começar a festa!',
  thumbnail: null,
  addedBy: null,
  addedById: null,
  isPlaying: false,
  trackPosition: 0,
  updatedAt: 0,
  skipVoters: [],
  skipTimerEndsAt: null
};

function ensureRoomPlaylist(room) {
  if (!room || Array.isArray(room.playlist)) return room;

  const playlist = (room.queue || []).map((item) => ({ ...item, status: 'queued' }));
  let playback = room.playback;

  if (playback?.videoId) {
    const playlistItemId = playback.playlistItemId || `playing_${playback.videoId}`;
    playlist.unshift({
      id: playlistItemId,
      videoId: playback.videoId,
      title: playback.title,
      artist: playback.artist,
      thumbnail: playback.thumbnail,
      addedBy: playback.addedBy || 'Anfitrião',
      votes: 0,
      status: 'playing'
    });
    playback = { ...playback, playlistItemId };
  }

  return { ...room, playback, playlist };
}

// Faz o parse do formato LRC "[00:12.50] Letra..." para array de objetos { time, text }
function parseSyncedLyrics(lrcText) {
  if (!lrcText) return [];
  const lines = lrcText.split('\n');
  const parsed = [];
  const timeRegex = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/;

  for (const line of lines) {
    const match = timeRegex.exec(line);
    if (match) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const milliseconds = parseInt(match[3].padEnd(3, '0'), 10);
      const timeInSeconds = minutes * 60 + seconds + milliseconds / 1000;
      const text = line.replace(timeRegex, '').trim();
      parsed.push({
        time: timeInSeconds,
        text: text || '♪'
      });
    }
  }
  return parsed;
}

function betterLyricsScrollEase(progress) {
  const cubic = (time, p1, p2) => 3 * (1 - time) ** 2 * time * p1 + 3 * (1 - time) * time ** 2 * p2 + time ** 3;
  let low = 0;
  let high = 1;
  let time = progress;
  for (let i = 0; i < 8; i += 1) {
    const x = cubic(time, 0.86, 0.2);
    if (Math.abs(x - progress) < 0.001) break;
    if (x < progress) low = time;
    else high = time;
    time = (low + high) / 2;
  }
  return cubic(time, 0, 1);
}

const BetterLyricsLine = React.memo(function BetterLyricsLine({ line, isCurrent, isHost, activeLineRef, seekRef }) {
  return (
    <p
      ref={isCurrent ? activeLineRef : null}
      onClick={isHost ? () => seekRef.current(line.time) : undefined}
      aria-current={isCurrent ? 'true' : undefined}
      data-active={isCurrent ? 'true' : 'false'}
      className={`better-lyrics-line select-none break-words px-2 ${isHost ? 'cursor-pointer' : ''}`}
    >
      {line.text}
    </p>
  );
}, (previous, next) =>
  previous.line === next.line && previous.isCurrent === next.isCurrent && previous.isHost === next.isHost &&
  previous.activeLineRef === next.activeLineRef && previous.seekRef === next.seekRef
);

const SyncedLyricsList = React.memo(function SyncedLyricsList({ lines, activeIndex, isHost, activeLineRef, seekRef }) {
  return (
    <div className="better-lyrics-list mx-auto w-full max-w-2xl text-center">
      {lines.map((line, index) => (
        <BetterLyricsLine
          key={`${line.time}-${index}`}
          line={line}
          isCurrent={index === activeIndex}
          isHost={isHost}
          activeLineRef={activeLineRef}
          seekRef={seekRef}
        />
      ))}
    </div>
  );
}, (previous, next) =>
  previous.lines === next.lines && previous.activeIndex === next.activeIndex && previous.isHost === next.isHost &&
  previous.activeLineRef === next.activeLineRef && previous.seekRef === next.seekRef
);

const TranslatedLyricsLine = React.memo(function TranslatedLyricsLine({ line, isCurrent, isHost, activeLineRef, seekRef }) {
  const cleanTranslated = (line.text || '').trim();
  const cleanOriginal = (line.originalText || '').trim();

  return (
    <div
      ref={isCurrent ? activeLineRef : null}
      onClick={isHost ? () => seekRef.current(line.time) : undefined}
      aria-current={isCurrent ? 'true' : undefined}
      data-active={isCurrent ? 'true' : 'false'}
      className={`better-lyrics-line select-none break-words px-2 py-1 transition-all duration-300 ${isHost ? 'cursor-pointer' : ''}`}
    >
      <p className="leading-snug">{cleanTranslated || line.text}</p>
      {cleanOriginal && cleanOriginal !== (cleanTranslated || line.text) && (
        <p className="text-xs sm:text-sm text-zinc-400 font-normal tracking-normal mt-1 opacity-75 select-text">
          {cleanOriginal}
        </p>
      )}
    </div>
  );
}, (previous, next) =>
  previous.line === next.line && previous.isCurrent === next.isCurrent && previous.isHost === next.isHost &&
  previous.activeLineRef === next.activeLineRef && previous.seekRef === next.seekRef
);

const SyncedTranslatedLyricsList = React.memo(function SyncedTranslatedLyricsList({ lines, activeIndex, isHost, activeLineRef, seekRef }) {
  return (
    <div className="better-lyrics-list mx-auto w-full max-w-2xl text-center">
      {lines.map((line, index) => (
        <TranslatedLyricsLine
          key={`${line.time}-${index}`}
          line={line}
          isCurrent={index === activeIndex}
          isHost={isHost}
          activeLineRef={activeLineRef}
          seekRef={seekRef}
        />
      ))}
    </div>
  );
}, (previous, next) =>
  previous.lines === next.lines && previous.activeIndex === next.activeIndex && previous.isHost === next.isHost &&
  previous.activeLineRef === next.activeLineRef && previous.seekRef === next.seekRef
);

const PARTY_THEME_SUGGESTIONS = [
  { name: 'Party dos anos 80', description: 'Clássicos oitentistas, synthpop e nostalgia pura — adicione o que quiser!' },
  { name: 'Retorno aos anos 2000', description: 'Hits marcantes dos anos 2000, pop e nostalgia — playlist livre!' },
  { name: 'Dia de Rock', description: 'Do rock clássico ao alternativo — solte suas guitarras favoritas!' },
  { name: 'Emo Era', description: 'Hinos emo e pop punk para cantar junto — mas vale qualquer estilo!' },
  { name: 'Embalos de Sábado à Noite', description: 'Disco, dance e batidas para animar a pista!' },
  { name: 'Festa Pop', description: 'Os maiores hits pop de ontem e de hoje — todos são livres para escolher!' },
  { name: 'Sexta Indie & Alt', description: 'Indie, alternativo e boas descobertas musicais.' },
  { name: 'Brasilidades & MPB', description: 'MPB, samba, pagode e clássicos nacionais para curtir junto.' }
];

const MAX_IMPORT_PLAYLIST_TRACKS = 100;

function extractYouTubePlaylistId(input) {
  if (!input) return null;
  const trimmed = String(input).trim();
  if (!/(?:youtube\.com|youtu\.be|music\.youtube\.com)/i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    const list = parsed.searchParams.get('list');
    if (list && /^[a-zA-Z0-9_-]{10,120}$/.test(list)) return list;
  } catch {}
  const match = trimmed.match(/[?&]list=([a-zA-Z0-9_-]{10,120})/);
  return match ? match[1] : null;
}

export default function App() {
  // Identidade e Avatar Fofo aleatório do usuário (persistidos para manter identidade do admin e convidados)
  const [userId] = useState(() => {
    try {
      const stored = localStorage.getItem('party_user_id');
      if (stored) return stored;
      const generated = 'user_' + Math.random().toString(36).substring(2, 9);
      localStorage.setItem('party_user_id', generated);
      return generated;
    } catch {
      return 'user_' + Math.random().toString(36).substring(2, 9);
    }
  });
  const [userAvatar, setUserAvatar] = useState(() => {
    try {
      const stored = localStorage.getItem('party_user_avatar');
      if (stored) return stored;
    } catch {}
    return getRandomCuteAvatar('party_' + Math.random().toString(36).substring(2, 8));
  });
  const [username, setUsername] = useState(() => {
    try {
      return localStorage.getItem('party_username') || '';
    } catch {
      return '';
    }
  });
  const [previousNames, setPreviousNames] = useState(() => {
    try {
      const raw = localStorage.getItem('party_previous_names');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(Boolean).slice(0, 3) : [];
    } catch {
      return [];
    }
  });
  const [lastRoomInfo, setLastRoomInfo] = useState(() => {
    try {
      const raw = localStorage.getItem('party_last_room');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [isEditingModalOpen, setIsEditingModalOpen] = useState(false);
  const [editingModalFocus, setEditingModalFocus] = useState('room'); // 'room' | 'name'
  const [editingNameInput, setEditingNameInput] = useState('');
  const [editingAvatarInput, setEditingAvatarInput] = useState('');
  const [editingAvatarError, setEditingAvatarError] = useState('');
  const [editingRoomNameInput, setEditingRoomNameInput] = useState('');
  const [editingRoomDescriptionInput, setEditingRoomDescriptionInput] = useState('');
  const [showPollCreator, setShowPollCreator] = useState(false);
  const [pollOptionsInput, setPollOptionsInput] = useState(['Party dos anos 80', 'Dia de Rock']);
  const [editingRoomIconInput, setEditingRoomIconInput] = useState('');
  const [roomIconInput, setRoomIconInput] = useState(() => getRandomCuteAvatar('party_room_' + Math.random().toString(36).substring(2, 8)));
  const roomIconFileInputRef = useRef(null);
  const editRoomIconFileInputRef = useRef(null);
  const editUserAvatarFileInputRef = useRef(null);
  const [skipCountdownSeconds, setSkipCountdownSeconds] = useState(0);

  const rememberUserName = useCallback((nameToRemember) => {
    const clean = String(nameToRemember || '').trim().slice(0, 32);
    if (!clean) return;
    setPreviousNames((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== clean.toLowerCase());
      const next = [clean, ...filtered].slice(0, 3);
      try {
        localStorage.setItem('party_previous_names', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const handleUsernameChange = (newVal) => {
    setUsername(newVal);
    try {
      localStorage.setItem('party_username', newVal);
    } catch {}
  };

  const handleAvatarChange = (newVal) => {
    setUserAvatar(newVal);
    try {
      localStorage.setItem('party_user_avatar', newVal);
    } catch {}
  };

  const [inRoom, setInRoom] = useState(false);

  // Dados de criação / entrada na sala
  const [mode, setMode] = useState(() => new URLSearchParams(window.location.search).has('room') ? 'join' : 'create'); // 'create' | 'join'
  const [roomNameInput, setRoomNameInput] = useState('Party dos anos 80');
  const [roomDescriptionInput, setRoomDescriptionInput] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState(() => new URLSearchParams(window.location.search).get('room') || '');
  const [pinInput, setPinInput] = useState(() => new URLSearchParams(window.location.search).get('pin') || '1234');
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [isJoiningRoom, setIsJoiningRoom] = useState(false);

  // Estado Sincronizado da Sala
  const [roomState, setRoomState] = useState(null);
  const [roomBrokerIndex, setRoomBrokerIndex] = useState(null);
  const roomRevisionRef = useRef(0);
  const joinedRoomConfirmedRef = useRef(false);

  // Estados Locais do Player no PC de cada usuário
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [volume, setVolume] = useState(80);
  const [isMuted, setIsMuted] = useState(false);
  const [localProgress, setLocalProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isResyncingPlayer, setIsResyncingPlayer] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState('');
  const [activePartyEffects, setActivePartyEffects] = useState([]);
  const [activityToasts, setActivityToasts] = useState([]);
  const lastShownActivityIdRef = useRef(null);
  const prevMembersRef = useRef(null);

  const dismissActivityToast = useCallback((toastId) => {
    setActivityToasts((prev) => prev.filter((item) => item.id !== toastId));
  }, []);

  const pushActivityToast = useCallback((text, { icon = '✨', tone = 'default', durationMs = 5000 } = {}) => {
    const cleanText = String(text || '').trim();
    if (!cleanText) return;
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setActivityToasts((prev) => [...prev.slice(-3), { id, text: cleanText, icon, tone, createdAt: Date.now() }]);
    window.setTimeout(() => {
      setActivityToasts((prev) => prev.filter((item) => item.id !== id));
    }, durationMs);
  }, []);

  // Exibe atividades da sala (que não sejam mensagens novas) como toasts personalizados
  useEffect(() => {
    if (!inRoom || !roomState?.lastActivity?.id) return;
    const activity = roomState.lastActivity;
    if (lastShownActivityIdRef.current === activity.id) return;
    lastShownActivityIdRef.current = activity.id;
    pushActivityToast(activity.text, { icon: activity.icon || '✨', tone: activity.tone || 'default' });
  }, [inRoom, roomState?.lastActivity?.id, pushActivityToast]);

  // Detecta entrada e saída de membros para exibir toast personalizado e tocar alerta sonoro
  useEffect(() => {
    if (!inRoom || !roomState?.roomId) {
      prevMembersRef.current = null;
      return;
    }
    const currentMembers = roomState.members || [];
    if (prevMembersRef.current === null) {
      prevMembersRef.current = currentMembers;
      return;
    }
    const prevMembers = prevMembersRef.current;
    const prevIds = new Set(prevMembers.map((m) => m.id));
    const currentIds = new Set(currentMembers.map((m) => m.id));

    const joined = currentMembers.filter((m) => !prevIds.has(m.id) && m.id !== userId);
    const left = prevMembers.filter((m) => !currentIds.has(m.id) && m.id !== userId);

    if (joined.length > 0) {
      joined.forEach((member) => {
        pushActivityToast(`${member.name || 'Alguém'} entrou na sala!`, { icon: '👋', tone: 'join' });
      });
      playMemberPresenceSound('join');
    }
    if (left.length > 0) {
      left.forEach((member) => {
        pushActivityToast(`${member.name || 'Alguém'} saiu da sala.`, { icon: '🚪', tone: 'leave' });
      });
      playMemberPresenceSound('leave');
    }

    prevMembersRef.current = currentMembers;
  }, [inRoom, roomState?.roomId, roomState?.members, userId, pushActivityToast]);

  // A cada 30 minutos, anuncia o Rei do Chat/Party como um toast (sem poluir o chat)
  useEffect(() => {
    if (!inRoom || !roomState?.roomId) return;
    const THIRTY_MINUTES_MS = 30 * 60 * 1000;
    const kingToastTimer = setInterval(() => {
      const currentRoom = roomStateRef.current;
      if (!currentRoom || currentRoom.closedAt) return;
      const king = getPartyKing(currentRoom);
      if (king && king.score > 0) {
        pushActivityToast(
          `${king.name} é o Rei do Chat com ${king.score} pts!`,
          { icon: '👑', tone: 'king', durationMs: 7000 }
        );
      }
    }, THIRTY_MINUTES_MS);
    return () => clearInterval(kingToastTimer);
  }, [inRoom, roomState?.roomId, pushActivityToast]);
  const [effectCooldown, setEffectCooldown] = useState(false);

  // Estados da Busca (Inicia VAZIA a critério do usuário)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [suggestedTracks, setSuggestedTracks] = useState([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [isImportingPlaylist, setIsImportingPlaylist] = useState(false);
  const [playlistImportStatus, setPlaylistImportStatus] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // Abas: 'queue' | 'search' | 'lyrics' | 'chat'
  const [activeTab, setActiveTab] = useState('search');
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [unreadMentionCount, setUnreadMentionCount] = useState(0);
  const [mentionQuery, setMentionQuery] = useState(null);
  const [mentionHighlightIndex, setMentionHighlightIndex] = useState(0);
  const [isChatMuted, setIsChatMuted] = useState(() => {
    try {
      return localStorage.getItem('party_chat_muted') === 'true';
    } catch {
      return false;
    }
  });
  const [chatInput, setChatInput] = useState('');
  const [gifInput, setGifInput] = useState('');
  const [gifSearchQuery, setGifSearchQuery] = useState('');
  const [gifResults, setGifResults] = useState([]);
  const [isSearchingGifs, setIsSearchingGifs] = useState(false);
  const [isSendingGif, setIsSendingGif] = useState(false);
  const [chatError, setChatError] = useState('');
  const [showGifInput, setShowGifInput] = useState(false);
  const [showAvatarTenorModal, setShowAvatarTenorModal] = useState(false);
  const [avatarTenorTarget, setAvatarTenorTarget] = useState('edit');
  const [avatarTenorError, setAvatarTenorError] = useState('');
  const [showNews, setShowNews] = useState(false);
  const [isAutoNewsOpen, setIsAutoNewsOpen] = useState(false);
  const [seenNewsVersion, setSeenNewsVersion] = useState(() => {
    try {
      return localStorage.getItem(NEWS_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const hasUnseenNews = Boolean(LATEST_RELEASE_VERSION) && seenNewsVersion !== LATEST_RELEASE_VERSION;
  const openNewsPanel = useCallback(() => {
    setIsAutoNewsOpen(false);
    setShowNews(true);
  }, []);
  const closeNewsPanel = useCallback(() => {
    setShowNews(false);
    setIsAutoNewsOpen(false);
    if (LATEST_RELEASE_VERSION) {
      setSeenNewsVersion(LATEST_RELEASE_VERSION);
      try {
        localStorage.setItem(NEWS_STORAGE_KEY, LATEST_RELEASE_VERSION);
      } catch {}
    }
  }, []);
  const [showInstallHelp, setShowInstallHelp] = useState(false);

  // Exibe automaticamente a notificação de novidades ao logar na party após um novo deploy
  useEffect(() => {
    if (!inRoom || !hasUnseenNews) return;
    setIsAutoNewsOpen(true);
    setShowNews(true);
  }, [inRoom, hasUnseenNews]);
  const closeTenorGifModal = useCallback(() => setShowGifInput(false), []);
  const closeAvatarTenorModal = useCallback(() => {
    setShowAvatarTenorModal(false);
    setAvatarTenorError('');
  }, []);

  const handleOpenAvatarTenorModal = useCallback((target = 'edit') => {
    setAvatarTenorTarget(target);
    setAvatarTenorError('');
    setGifInput('');
    setShowAvatarTenorModal(true);
  }, []);

  const handleSelectAvatarTenorGif = useCallback((selectedGif) => {
    let rawUrl = '';
    if (typeof selectedGif === 'string') {
      rawUrl = selectedGif;
    } else if (selectedGif && typeof selectedGif === 'object') {
      rawUrl = selectedGif.url || selectedGif.previewUrl || '';
    } else {
      rawUrl = gifInput;
    }
    const trimmed = String(rawUrl || '').trim();
    const tenorNormalized = normalizeTenorGifUrl(trimmed);
    let finalUrl = '';
    if (tenorNormalized?.kind === 'image' && tenorNormalized.url) {
      finalUrl = tenorNormalized.url;
    } else if (/^https?:\/\/\S+$/i.test(trimmed)) {
      finalUrl = trimmed;
    }
    if (!finalUrl) {
      setAvatarTenorError('Selecione um GIF ou cole um link válido (https://...).');
      return;
    }
    if (avatarTenorTarget === 'lobby') {
      handleAvatarChange(finalUrl);
      setErrorMsg('');
    } else {
      setEditingAvatarInput(finalUrl);
      setEditingAvatarError('');
    }
    setGifInput('');
    setAvatarTenorError('');
    setShowAvatarTenorModal(false);
  }, [avatarTenorTarget, gifInput]);
  const chatMessagesContainerRef = useRef(null);
  const chatEndRef = useRef(null);
  const chatInputRef = useRef(null);
  const lastPlayedEffectIdRef = useRef(null);
  const lastEffectTriggeredAtRef = useRef(0);
  const [isChatAtBottom, setIsChatAtBottom] = useState(true);
  const [hasNewMessagesBelow, setHasNewMessagesBelow] = useState(false);
  const isChatAtBottomRef = useRef(true);
  const lastScrolledChatIdRef = useRef(null);
  const prevActiveTabRef = useRef(activeTab);
  const avatarInputRef = useRef(null);
  const [installPrompt, setInstallPrompt] = useState(null);

  // Tema: Dark ou White (Light) mode persistido
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('party_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('party_theme', next);
      } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
  }, [theme]);

  const handleInstallApp = async () => {
    if (!installPrompt) {
      setShowInstallHelp(true);
      return;
    }
    try {
      await installPrompt.prompt();
    } catch {
      setShowInstallHelp(true);
    } finally {
      setInstallPrompt(null);
    }
  };

  // Estados do BetterLyrics (Letras Sincronizadas em Tempo Real)
  const [lyricsData, setLyricsData] = useState({
    loading: false,
    synced: [],
    plain: '',
    error: null
  });

  // Tradução de Letras integrada na aba Letras (BetterLyrics)
  const [showTranslatedLyrics, setShowTranslatedLyrics] = useState(false);
  const [lyricsOffset, setLyricsOffset] = useState(0);
  const [translationData, setTranslationData] = useState({
    loading: false,
    synced: [],
    plain: '',
    error: null,
    targetLang: 'pt'
  });

  // Monitoramento da Party Anterior (Online e Tocando Música)
  const [previousPartyStatus, setPreviousPartyStatus] = useState(null);
  const [partyNotificationsEnabled, setPartyNotificationsEnabled] = useState(() => {
    try {
      return localStorage.getItem('party_active_notifications_enabled') !== 'false';
    } catch {
      return true;
    }
  });
  const prevActiveRef = useRef(false);

  const playerRef = useRef(null);
  const ytApiReady = useRef(false);
  const activeLyricRef = useRef(null);
  const lyricScrollFrameRef = useRef(null);
  const seekLyricRef = useRef(() => {});
  const lyricsContainerRef = useRef(null);
  const syncServiceRef = useRef(null);

  const isHost = Boolean(roomState && roomState.hostId === userId);
  const isCoordinator = Boolean(roomState && getRoomCoordinatorId(roomState) === userId);

  // Refs de sincronização para garantir que callbacks e eventos nunca fiquem com closure defasada
  const roomStateRef = useRef(roomState);
  roomStateRef.current = roomState;

  const isHostRef = useRef(isHost);
  isHostRef.current = isHost;

  const isCoordinatorRef = useRef(isCoordinator);
  isCoordinatorRef.current = isCoordinator;

  const volumeRef = useRef(volume);
  volumeRef.current = volume;

  const usernameRef = useRef(username);
  usernameRef.current = username;

  const userAvatarRef = useRef(userAvatar);
  userAvatarRef.current = userAvatar;

  const handleSkipNextRef = useRef(() => {});
  const lastAdvancedTrackRef = useRef(null);
  const lastGuestSyncAtRef = useRef(0);
  const roomSessionIdRef = useRef(`join_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const lastPlayerUiUpdateRef = useRef(0);
  const manualSyncPendingRef = useRef(false);
  const lastHostVideoIdRef = useRef(null);
  const lastHostTimeRef = useRef(0);
  const lastHostCheckAtRef = useRef(0);
  const playerControlsHostModeRef = useRef(null);
  const playbackReceivedAtRef = useRef({ updatedAt: 0, localTime: 0 });
  const lastHandledSyncNonceRef = useRef(0);
  const lastGuestAutoSeekAtRef = useRef(0);
  const loadingVideoRef = useRef({ videoId: null, at: 0 });
  const hostStallTrackerRef = useRef({ videoId: null, lastTime: -1, lastMovedAt: 0, recoveryTriedAt: 0 });

  // 1. Atualiza o Favicon do navegador com o novo ícone da aplicação
  useEffect(() => {
    const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><rect width="36" height="36" rx="10" fill="#dc2626"/><circle cx="14" cy="22" r="3.5" fill="white"/><circle cx="23" cy="20" r="3.5" fill="white"/><path d="M17.5 22V11L26.5 9V20" stroke="white" stroke-width="2.6" stroke-linecap="round"/></svg>`;
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = `data:image/svg+xml,${encodeURIComponent(svgIcon)}`;
    document.title = 'Party Together — YouTube Music Sync';
  }, []);

  useEffect(() => {
    const onInstallAvailable = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    window.addEventListener('beforeinstallprompt', onInstallAvailable);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    return () => window.removeEventListener('beforeinstallprompt', onInstallAvailable);
  }, []);

  const handleToggleDesktopNotifications = async () => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') {
      const res = await Notification.requestPermission();
      if (res === 'granted') {
        setPartyNotificationsEnabled(true);
        try {
          localStorage.setItem('party_active_notifications_enabled', 'true');
        } catch {}
      }
    } else {
      const next = !partyNotificationsEnabled;
      setPartyNotificationsEnabled(next);
      try {
        localStorage.setItem('party_active_notifications_enabled', String(next));
      } catch {}
    }
  };

  const handleJoinPreviousPartyDirect = (statusToJoin) => {
    const targetRoomId = statusToJoin?.roomId || lastRoomInfo?.roomId;
    const targetPin = statusToJoin?.pinCode || lastRoomInfo?.pinCode || '1234';
    if (!targetRoomId) return;

    setMode('join');
    setRoomCodeInput(targetRoomId);
    setPinInput(targetPin);
    if (lastRoomInfo?.username) handleUsernameChange(lastRoomInfo.username);

    setTimeout(() => {
      const formEl = document.querySelector('form');
      if (formEl) {
        if (typeof formEl.requestSubmit === 'function') {
          formEl.requestSubmit();
        } else {
          formEl.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        }
      }
    }, 60);
  };

  // Monitora em background a última party que o usuário entrou e saiu
  useEffect(() => {
    if (inRoom || !lastRoomInfo?.roomId) {
      setPreviousPartyStatus(null);
      return;
    }

    const unwatch = watchRoomStatus({
      roomId: lastRoomInfo.roomId,
      onStatusChange: (status) => {
        setPreviousPartyStatus(status);

        // Se a party anterior está online e alguém está ouvindo música agora
        if (status.isActive && !prevActiveRef.current) {
          prevActiveRef.current = true;
          playPartyActiveChime();

          // Notificação de desktop no navegador se autorizada
          if (partyNotificationsEnabled && 'Notification' in window && Notification.permission === 'granted') {
            try {
              const notif = new Notification(`Party "${status.roomName || 'Party'}" está tocando!`, {
                body: `Tocando: "${status.playback.title || 'Música'}" de ${status.playback.artist || 'Artista'} (${status.memberCount} pessoa${status.memberCount === 1 ? '' : 's'} ouvindo). Clique para retornar!`,
                icon: '/icons/app-icon-192.png'
              });
              notif.onclick = () => {
                window.focus();
                handleJoinPreviousPartyDirect(status);
                notif.close();
              };
            } catch {}
          }
        } else if (!status.isActive) {
          prevActiveRef.current = false;
        }
      }
    });

    return () => {
      unwatch();
      prevActiveRef.current = false;
    };
  }, [inRoom, lastRoomInfo?.roomId, partyNotificationsEnabled]);

  // 2. Carrega a API oficial de IFrame do YouTube
  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

      window.onYouTubeIframeAPIReady = () => {
        ytApiReady.current = true;
      };
    } else {
      ytApiReady.current = true;
    }
  }, []);

  // 3. Sincronização em Tempo Real (Global MQTT WebSockets + BroadcastChannel Local)
  useEffect(() => {
    if (!inRoom || !roomState?.roomId) return;

    const currentRoomId = roomState.roomId;
    const sync = startRoomSync({
      roomId: currentRoomId,
      isHost: isCoordinator,
      brokerIndex: roomBrokerIndex,
      onStateUpdate: (remoteState) => {
        if (remoteState?.closedAt) {
          try {
            localStorage.removeItem(`party_room_${normalizeRoomCode(currentRoomId)}`);
          } catch {}
          setInRoom(false);
          setRoomState(null);
          setErrorMsg('A sala foi encerrada pelo anfitrião.');
          joinedRoomConfirmedRef.current = false;
          if (playerRef.current) {
            playerRef.current.destroy();
            playerRef.current = null;
          }
          return;
        }
        const nextRoom = ensureMemberChatColors(ensureRoomPlaylist(remoteState));
        if (
          !isCoordinatorRef.current && joinedRoomConfirmedRef.current &&
          !(nextRoom.members || []).some((member) => member.id === userId)
        ) {
          try {
            localStorage.removeItem(`party_room_${normalizeRoomCode(currentRoomId)}`);
          } catch {}
          setInRoom(false);
          setRoomState(null);
          setErrorMsg('Você foi removido desta party pelo anfitrião.');
          joinedRoomConfirmedRef.current = false;
          if (playerRef.current) {
            playerRef.current.destroy();
            playerRef.current = null;
          }
          return;
        }
        if (!isCoordinatorRef.current && (nextRoom.members || []).some((member) => member.id === userId)) {
          joinedRoomConfirmedRef.current = true;
        }
        setRoomState((prev) => {
          if (!prev) {
            roomRevisionRef.current = Number(nextRoom.stateVersion) || 0;
            if (nextRoom.playback?.updatedAt) {
              playbackReceivedAtRef.current = { updatedAt: nextRoom.playback.updatedAt, localTime: Date.now() };
            }
            return nextRoom;
          }
          const currentVersion = Number(prev.stateVersion) || 0;
          const remoteVersion = Number(nextRoom.stateVersion) || 0;
          // Ignora snapshots antigos que podem chegar atrasados pelo MQTT.
          if (remoteVersion < currentVersion) return prev;
          if (isCoordinatorRef.current && remoteVersion <= currentVersion) {
            return prev;
          }
          roomRevisionRef.current = Math.max(roomRevisionRef.current, remoteVersion);

          if (
            nextRoom.playback?.updatedAt &&
            nextRoom.playback.updatedAt !== playbackReceivedAtRef.current.updatedAt
          ) {
            playbackReceivedAtRef.current = { updatedAt: nextRoom.playback.updatedAt, localTime: Date.now() };
          }

          // Enquanto o convidado aguarda confirmação de entrada pelo coordenador, preserva sua presença local otimista
          let mergedMembers = nextRoom.members || [];
          if (!isCoordinatorRef.current && !joinedRoomConfirmedRef.current && !mergedMembers.some((m) => m.id === userId)) {
            const localSelf = (prev.members || []).find((m) => m.id === userId);
            if (localSelf) mergedMembers = [...mergedMembers, localSelf];
          }

          const previousMessages = new Map((prev.chat || []).map((message) => [message.id, message]));
          const mergedChat = (nextRoom.chat || []).map((message) => {
            const previous = previousMessages.get(message.id);
            if (!previous) return message;
            const sameMessage = ['senderId', 'senderName', 'type', 'text', 'gifKind', 'gifUrl', 'color', 'createdAt', 'editedAt']
              .every((key) => previous[key] === message[key]);
            return sameMessage ? previous : message;
          });
          const chatUnchanged = mergedChat.length === (prev.chat || []).length && mergedChat.every((message, index) => message === prev.chat[index]);
          return chatUnchanged
            ? { ...nextRoom, members: mergedMembers, chat: prev.chat || [] }
            : { ...nextRoom, members: mergedMembers, chat: mergedChat };
        });
      },
      onAction: (action) => {
        if (!isCoordinatorRef.current) return;
        handleHostProcessGuestAction(action);
      }
    });

    syncServiceRef.current = sync;
    let joinRetryTimer = null;

    if (isCoordinator) {
      joinedRoomConfirmedRef.current = true;
      sync.broadcastState(roomStateRef.current);
    } else {
      const sendJoinAction = () => sync.sendAction({
          type: 'USER_JOINED',
          member: {
            id: userId,
            name: usernameRef.current.trim(),
            avatar: userAvatarRef.current,
            isHost: false,
            joinSessionId: roomSessionIdRef.current,
            lastSeen: Date.now()
          }
        });
      joinedRoomConfirmedRef.current = false;
      sendJoinAction();
      joinRetryTimer = setInterval(() => {
        if (!joinedRoomConfirmedRef.current) sendJoinAction();
      }, 5000);
    }

    return () => {
      if (joinRetryTimer) clearInterval(joinRetryTimer);
      sync.destroy();
      syncServiceRef.current = null;
    };
  }, [inRoom, roomState?.roomId, isCoordinator, roomBrokerIndex, userId]);

  const buildCoordinatorLeaveRoomState = (currentRoom, leavingUserId, leavingIsHost) => {
    const members = currentRoom.members || [];
    const idsToRemove = leavingIsHost ? [leavingUserId, currentRoom.hostId].filter(Boolean) : [leavingUserId];
    const leavingMember = members.find((m) => idsToRemove.includes(m.id));
    const updatedMembers = members.filter((m) => !idsToRemove.includes(m.id));
    const updatedHistory = leavingMember
      ? upsertMemberHistory(currentRoom.memberHistory || [], leavingMember)
      : (currentRoom.memberHistory || []);
    const isEmpty = updatedMembers.length === 0;

    return {
      ...currentRoom,
      members: updatedMembers,
      memberHistory: updatedHistory,
      partyScores: resetPartyScores(currentRoom.partyScores, idsToRemove),
      partyScoresResetAt: getPartyScoresResetAt(currentRoom),
      playback: isEmpty
        ? { ...(currentRoom.playback || INITIAL_PLAYBACK_STATE), isPlaying: false, updatedAt: Date.now() }
        : reconcileSkipVotes(currentRoom.playback, updatedMembers)
    };
  };

  // Batimento de presença dos convidados e anfitrião
  useEffect(() => {
    if (!inRoom || !roomState?.roomId) return;
    const presenceTimer = setInterval(() => {
      syncServiceRef.current?.sendAction({ type: 'USER_HEARTBEAT', userId });
    }, PRESENCE_HEARTBEAT_MS);
    let leaveHandled = false;
    const handleLeave = () => {
      if (leaveHandled) return;
      leaveHandled = true;
      const currentRoom = roomStateRef.current;
      if (isCoordinatorRef.current && currentRoom) {
        const cleanId = normalizeRoomCode(currentRoom.roomId);
        broadcastRoomState(buildCoordinatorLeaveRoomState(currentRoom, userId, isHostRef.current));
        try {
          localStorage.setItem(`party_exited_${cleanId}`, String(Date.now()));
        } catch {}
      } else {
        syncServiceRef.current?.sendAction({ type: 'USER_LEFT', userId });
      }
    };
    window.addEventListener('beforeunload', handleLeave);
    window.addEventListener('pagehide', handleLeave);
    return () => {
      clearInterval(presenceTimer);
      window.removeEventListener('beforeunload', handleLeave);
      window.removeEventListener('pagehide', handleLeave);
    };
  }, [inRoom, roomState?.roomId, userId]);

  useEffect(() => {
    if (!inRoom || !isCoordinator) return;
    const presenceSweep = setInterval(() => {
      const current = roomStateRef.current;
      if (!current) return;
      const now = Date.now();
      const cutoff = now - PRESENCE_TIMEOUT_MS;
      const nextMembers = (current.members || []).filter((member) =>
        member.id === userId || (member.lastSeen || member.joinedAt || 0) >= cutoff
      );
      const removedIds = (current.members || [])
        .filter((member) => !nextMembers.some((kept) => kept.id === member.id))
        .map((member) => member.id);
      const pruned = pruneExpiredPartyScores(current, now);
      const membersChanged = nextMembers.length !== (current.members || []).length;
      if (membersChanged || pruned.wasReset || pruned.cycleExpired) {
        const nextScores = membersChanged
          ? resetPartyScores(pruned.partyScores, removedIds)
          : pruned.partyScores;
        broadcastRoomState({
          ...current,
          members: nextMembers,
          partyScores: nextScores,
          partyScoresResetAt: pruned.partyScoresResetAt,
          playback: reconcileSkipVotes(current.playback, nextMembers)
        });
      }
    }, 10000);
    return () => {
      clearInterval(presenceSweep);
    };
  }, [inRoom, isCoordinator, userId]);

  const broadcastRoomState = (newState) => {
    const prevRoom = roomStateRef.current;
    const now = Date.now();
    const pruned = pruneExpiredPartyScores(newState, now);
    let finalState = {
      ...newState,
      partyScores: pruned.partyScores,
      partyScoresResetAt: pruned.partyScoresResetAt
    };

    if (pruned.cycleExpired && pruned.wasReset && !newState.closedAt) {
      finalState = {
        ...finalState,
        lastActivity: {
          id: `act_score_reset_${now}_${Math.random().toString(36).slice(2, 6)}`,
          icon: '⏱️',
          tone: 'default',
          text: 'A pontuação da party foi zerada automaticamente (ciclo de 6 horas).',
          createdAt: now
        }
      };
    }

    const nextVersion = Math.max(
      roomRevisionRef.current,
      Number(prevRoom?.stateVersion) || 0,
      Number(finalState.stateVersion) || 0
    ) + 1;
    roomRevisionRef.current = nextVersion;
    const stateWithVersion = ensureRoomPlaylist({ ...finalState, stateVersion: nextVersion });
    roomStateRef.current = stateWithVersion;
    setRoomState(stateWithVersion);
    if (syncServiceRef.current) {
      syncServiceRef.current.broadcastState(stateWithVersion);
    } else {
      try {
        localStorage.setItem(`party_room_${stateWithVersion.roomId}`, JSON.stringify(stateWithVersion));
      } catch {}
    }
  };

  // O Anfitrião processa ações disparadas por convidados (adicionar à fila, voto, novo participante, pular música, alterar nome)
  const handleHostProcessGuestAction = (action) => {
    const currentRoom = roomStateRef.current;
    if (!currentRoom) return;

    if (action.type === 'ADD_TO_QUEUE') {
      const track = action.track;
      if (!track) return;
      const alreadyActive = currentRoom.playback?.videoId === track.videoId || (currentRoom.playlist || []).some((item) =>
        item.videoId === track.videoId && ['queued', 'playing'].includes(item.status)
      );
      if (alreadyActive) return;

      const nextScores = incrementPartyScore(currentRoom, action.senderId, PARTY_SCORE_POINTS.ADD_TRACK, 'tracks');

      // Se não havia nenhuma música tocando na sala, começa imediatamente!
      if (!currentRoom.playback.videoId) {
        const playlistItem = { ...createPlaylistItem(track, action.senderName || 'Convidado', 'playing'), addedById: action.senderId };
        lastAdvancedTrackRef.current = null;
        loadingVideoRef.current = { videoId: track.videoId, at: Date.now() };
        hostStallTrackerRef.current = { videoId: track.videoId, lastTime: -1, lastMovedAt: Date.now(), recoveryTriedAt: 0 };
        if (playerRef.current && typeof playerRef.current.loadVideoById === 'function') {
          playerRef.current.loadVideoById({ videoId: track.videoId, startSeconds: 0 });
        }
        broadcastRoomState({
          ...currentRoom,
          partyScores: nextScores,
          playlist: [...(currentRoom.playlist || []), playlistItem],
          playback: {
            videoId: track.videoId,
            title: track.title,
            artist: track.artist,
            thumbnail: track.thumbnail,
            addedBy: action.senderName || 'Convidado',
            addedById: action.senderId,
            playlistItemId: playlistItem.id,
            isPlaying: true,
            trackPosition: 0,
            updatedAt: Date.now(),
            skipVoters: [],
            skipTimerEndsAt: null
          }
        });
      } else {
        const newQueueItem = { ...createPlaylistItem(track, action.senderName || 'Convidado'), addedById: action.senderId, voters: action.senderId ? [action.senderId] : [] };
        broadcastRoomState({
          ...currentRoom,
          partyScores: nextScores,
          queue: [...(currentRoom.queue || []), newQueueItem],
          playlist: [...(currentRoom.playlist || []), newQueueItem]
        });
      }
    } else if (action.type === 'VOTE_TRACK') {
      const queue = currentRoom.queue || [];
      const target = queue.find((item) => item.id === action.itemId);
      if (!target || !action.senderId) return;
      const hasVoted = (target.voters || []).includes(action.senderId);
      const updatedQueue = queue
        .map((item) => {
          if (item.id !== action.itemId) return item;
          const voters = item.voters || [];
          return hasVoted
            ? { ...item, votes: Math.max(0, (item.votes || 0) - 1), voters: voters.filter((id) => id !== action.senderId) }
            : { ...item, votes: (item.votes || 0) + 1, voters: [...voters, action.senderId] };
        })
        .sort((a, b) => (b.votes || 0) - (a.votes || 0));

      broadcastRoomState({
        ...currentRoom,
        queue: updatedQueue,
        partyScores: !hasVoted
          ? incrementPartyScore(currentRoom, action.senderId, PARTY_SCORE_POINTS.VOTE_TRACK, 'votes')
          : currentRoom.partyScores
      });
    } else if (action.type === 'VOTE_SKIP_TRACK') {
      if (!currentRoom.playback?.videoId || !action.senderId) return;
      const currentVoters = Array.isArray(currentRoom.playback.skipVoters) ? currentRoom.playback.skipVoters : [];
      const hasVotedSkip = currentVoters.includes(action.senderId);
      const nextVoters = hasVotedSkip
        ? currentVoters.filter((id) => id !== action.senderId)
        : [...currentVoters, action.senderId];
      const nextPlayback = reconcileSkipVotes(
        { ...currentRoom.playback, skipVoters: nextVoters },
        currentRoom.members || []
      );
      broadcastRoomState({
        ...currentRoom,
        playback: nextPlayback,
        partyScores: !hasVotedSkip
          ? incrementPartyScore(currentRoom, action.senderId, PARTY_SCORE_POINTS.VOTE_SKIP, 'votes')
          : currentRoom.partyScores
      });
    } else if (action.type === 'RENAME_USER') {
      if (!action.userId || !action.newName) return;
      const renamedRoom = applyUserRenameToRoom(currentRoom, action.userId, action.newName, action.oldName || '');
      broadcastRoomState(renamedRoom);
    } else if (action.type === 'UPDATE_AVATAR') {
      if (!action.userId || !action.avatar) return;
      if (!isAvatarDataWithinLimit(action.avatar)) return;
      const nextMembers = (currentRoom.members || []).map((m) =>
        m.id === action.userId ? { ...m, avatar: action.avatar } : m
      );
      const nextHistory = (currentRoom.memberHistory || []).map((m) =>
        m.id === action.userId ? { ...m, avatar: action.avatar } : m
      );
      broadcastRoomState({
        ...currentRoom,
        members: nextMembers,
        memberHistory: nextHistory
      });
    } else if (action.type === 'RENAME_ROOM') {
      const cleanName = action.newName ? String(action.newName).trim().slice(0, 50) : currentRoom.roomName;
      const nextIcon = action.newIcon !== undefined ? action.newIcon : currentRoom.roomIcon;
      const nextDescription = action.newDescription !== undefined
        ? String(action.newDescription || '').trim().slice(0, 140)
        : (currentRoom.roomDescription || '');
      broadcastRoomState({
        ...currentRoom,
        roomName: cleanName,
        roomIcon: nextIcon,
        roomDescription: nextDescription
      });
    } else if (action.type === 'USER_JOINED') {
      if (!action.member || !action.member.id) return;
      const cleanJoinName = String(action.member.name || 'Convidado').trim().slice(0, 32);
      const members = currentRoom.members || [];
      const history = currentRoom.memberHistory || [];

      // Procura membro existente por ID ou por nome usado anteriormente na sala
      const matchByNameOrId = (item) =>
        item.id === action.member.id ||
        (cleanJoinName && (item.namesHistory || [item.name]).some((n) => n && n.toLowerCase() === cleanJoinName.toLowerCase()));

      const existingMember = members.find(matchByNameOrId);
      const historyProfile = history.find(matchByNameOrId);
      const previousProfile = existingMember || historyProfile;

      const mergedNames = Array.from(
        new Set([...(previousProfile?.namesHistory || []), previousProfile?.name, cleanJoinName].filter(Boolean))
      );

      const member = {
        ...previousProfile,
        ...action.member,
        id: action.member.id,
        name: cleanJoinName,
        namesHistory: mergedNames,
        isHost: action.member.id === currentRoom.hostId,
        lastSeen: Date.now(),
        avatar: !isAvatarDataWithinLimit(action.member.avatar)
          ? getRandomCuteAvatar(cleanJoinName || action.member.id)
          : (action.member.avatar || previousProfile?.avatar),
        color: previousProfile?.color || getAvailableChatColor(members)
      };

      const filteredMembers = members.filter((m) => !matchByNameOrId(m));
      const updatedMembers = [...filteredMembers, member];
      const updatedHistory = upsertMemberHistory(history, member);
      const isNewJoinSession =
        !existingMember ||
        (action.member.joinSessionId && existingMember.joinSessionId !== action.member.joinSessionId);
      const nextPartyScores = isNewJoinSession
        ? resetPartyScores(currentRoom.partyScores, [action.member.id, existingMember?.id, historyProfile?.id])
        : currentRoom.partyScores;

      let nextRoomState = {
        ...currentRoom,
        members: updatedMembers,
        memberHistory: updatedHistory,
        partyScores: nextPartyScores,
        playback: reconcileSkipVotes(currentRoom.playback, updatedMembers)
      };

      if (previousProfile && previousProfile.name && previousProfile.name !== cleanJoinName) {
        nextRoomState = applyUserRenameToRoom(nextRoomState, member.id, cleanJoinName, previousProfile.name);
      }

      broadcastRoomState(nextRoomState);
    } else if (action.type === 'USER_LEFT') {
      const members = currentRoom.members || [];
      const leavingMember = members.find((m) => m.id === action.userId);
      const updatedMembers = members.filter((m) => m.id !== action.userId);
      const nextPartyScores = resetPartyScores(currentRoom.partyScores, action.userId);
      if (updatedMembers.length === members.length && nextPartyScores === currentRoom.partyScores) return;
      const updatedHistory = leavingMember ? upsertMemberHistory(currentRoom.memberHistory || [], leavingMember) : (currentRoom.memberHistory || []);

      broadcastRoomState({
        ...currentRoom,
        members: updatedMembers,
        memberHistory: updatedHistory,
        partyScores: nextPartyScores,
        playback: reconcileSkipVotes(currentRoom.playback, updatedMembers)
      });
    } else if (action.type === 'USER_RETURNED_CLEAR_CACHE') {
      // Quando um usuário retorna à party da qual havia saído, a lista de músicas e o chat devem estar limpos, evitando cache
      broadcastRoomState({
        ...currentRoom,
        chat: [],
        queue: [],
        playlist: []
      });
    } else if (action.type === 'USER_HEARTBEAT') {
      const members = currentRoom.members || [];
      if (!members.some((member) => member.id === action.userId)) return;
      broadcastRoomState({
        ...currentRoom,
        members: members.map((member) => member.id === action.userId ? { ...member, lastSeen: Date.now() } : member)
      });
    } else if (action.type === 'REMOVE_TRACK') {
      const item = (currentRoom.queue || []).find((track) => track.id === action.itemId);
      if (!item || (action.senderId !== currentRoom.hostId && item.addedById !== action.senderId)) return;
      broadcastRoomState({
        ...currentRoom,
        queue: (currentRoom.queue || []).filter((track) => track.id !== action.itemId),
        playlist: (currentRoom.playlist || []).filter((track) => track.id !== action.itemId)
      });
    } else if (action.type === 'CLEAR_QUEUE') {
      if (action.senderId !== currentRoom.hostId) return;
      if (!(currentRoom.queue || []).length && !(currentRoom.playlist || []).length) return;
      broadcastRoomState({
        ...currentRoom,
        queue: [],
        playlist: []
      });
    } else if (action.type === 'CREATE_THEME_POLL') {
      const cleanOptions = (action.options || [])
        .map((opt) => String(opt || '').trim().slice(0, 50))
        .filter(Boolean)
        .filter((val, idx, arr) => arr.findIndex((x) => x.toLowerCase() === val.toLowerCase()) === idx)
        .slice(0, 4);
      if (cleanOptions.length < 2) return;
      const sender = (currentRoom.members || []).find((m) => m.id === action.senderId);
      const creatorName = String(sender?.name || action.senderName || 'Convidado').slice(0, 32);
      const poll = {
        id: `poll_${Date.now()}`,
        createdBy: creatorName,
        createdById: action.senderId,
        createdAt: Date.now(),
        options: cleanOptions.map((label, idx) => {
          const preset = PARTY_THEME_SUGGESTIONS.find((t) => t.name.toLowerCase() === label.toLowerCase());
          return {
            id: `opt_${idx}_${Date.now()}`,
            label,
            description: preset?.description || '',
            voters: []
          };
        })
      };
      broadcastRoomState({
        ...currentRoom,
        themePoll: poll,
        lastActivity: {
          id: `act_poll_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          icon: '📊',
          tone: 'default',
          text: `${creatorName} criou uma enquete para mudar o tema da party!`,
          createdAt: Date.now()
        },
        partyScores: incrementPartyScore(currentRoom, action.senderId, PARTY_SCORE_POINTS.CREATE_POLL, 'votes')
      });
    } else if (action.type === 'VOTE_THEME_POLL') {
      const poll = currentRoom.themePoll;
      if (!poll || !action.senderId || !action.optionId) return;
      let addedVote = false;
      const nextOptions = (poll.options || []).map((opt) => {
        const votersWithoutUser = (opt.voters || []).filter((id) => id !== action.senderId);
        if (opt.id === action.optionId) {
          const alreadyVotedHere = (opt.voters || []).includes(action.senderId);
          if (!alreadyVotedHere) addedVote = true;
          return { ...opt, voters: alreadyVotedHere ? votersWithoutUser : [...votersWithoutUser, action.senderId] };
        }
        return { ...opt, voters: votersWithoutUser };
      });
      broadcastRoomState({
        ...currentRoom,
        themePoll: { ...poll, options: nextOptions },
        partyScores: addedVote
          ? incrementPartyScore(currentRoom, action.senderId, PARTY_SCORE_POINTS.VOTE_POLL, 'votes')
          : currentRoom.partyScores
      });
    } else if (action.type === 'APPLY_THEME_POLL') {
      if (action.senderId !== currentRoom.hostId || !currentRoom.themePoll) return;
      const chosen = (currentRoom.themePoll.options || []).find((opt) => opt.id === action.optionId);
      if (!chosen) return;
      broadcastRoomState({
        ...currentRoom,
        roomName: chosen.label,
        roomDescription: chosen.description || currentRoom.roomDescription || '',
        themePoll: null,
        lastActivity: {
          id: `act_theme_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          icon: '🎉',
          tone: 'default',
          text: `O tema da party foi atualizado para "${chosen.label}"!`,
          createdAt: Date.now()
        }
      });
    } else if (action.type === 'CLOSE_THEME_POLL') {
      if (!currentRoom.themePoll) return;
      if (action.senderId !== currentRoom.hostId && action.senderId !== currentRoom.themePoll.createdById) return;
      broadcastRoomState({
        ...currentRoom,
        themePoll: null
      });
    } else if (action.type === 'CLEAR_CHAT') {
      if (action.senderId !== currentRoom.hostId) return;
      if (!(currentRoom.chat || []).length) return;
      broadcastRoomState({
        ...currentRoom,
        chat: []
      });
    } else if (action.type === 'KICK_MEMBER') {
      if (action.senderId !== currentRoom.hostId || action.userId === currentRoom.hostId) return;
      const members = currentRoom.members || [];
      const nextMembers = members.filter((member) => member.id !== action.userId);
      if (nextMembers.length !== members.length) {
        broadcastRoomState({
          ...currentRoom,
          members: nextMembers,
          partyScores: resetPartyScores(currentRoom.partyScores, action.userId),
          playback: reconcileSkipVotes(currentRoom.playback, nextMembers)
        });
      }
    } else if (action.type === 'CHAT_MESSAGE') {
      const message = action.message;
      if (!message?.senderId) return;
      if (message.senderId === 'system') {
        const sysText = String(message.text || '').trim();
        if (!sysText) return;
        broadcastRoomState({
          ...currentRoom,
          lastActivity: {
            id: message.id || `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            icon: '✨',
            tone: 'default',
            text: sysText,
            createdAt: Date.now()
          }
        });
        return;
      }
      const isGif = message.type === 'gif';
      const tenorGif = isGif ? normalizeTenorGifUrl(message.gifUrl || '') : null;
      const text = String(message.text || '').trim().slice(0, MAX_CHAT_CHARACTERS);
      if ((isGif && tenorGif?.kind !== 'image') || (!isGif && !text)) return;
      const sender = (currentRoom.members || []).find((member) => member.id === message.senderId);
      const mentions = isGif ? [] : extractMentionsFromText(text, currentRoom.members || []);
      const messages = [...(currentRoom.chat || []), {
        id: message.id || `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        senderId: message.senderId,
        senderName: String(sender?.name || message.senderName || 'Convidado').slice(0, 32),
        type: isGif ? 'gif' : 'text',
        text,
        mentions,
        gifKind: tenorGif?.kind,
        gifUrl: tenorGif?.url,
        color: sender?.color || getUserColor(message.senderId),
        createdAt: Date.now()
      }].slice(-MAX_CHAT_MESSAGES);
      broadcastRoomState({
        ...currentRoom,
        chat: messages,
        partyScores: message.senderId !== 'system'
          ? incrementPartyScore(currentRoom, message.senderId, PARTY_SCORE_POINTS.CHAT_MESSAGE, 'messages')
          : currentRoom.partyScores
      });
    } else if (action.type === 'EDIT_CHAT_MESSAGE') {
      if (!action.messageId || !action.senderId) return;
      const cleanText = String(action.text || '').trim().slice(0, MAX_CHAT_CHARACTERS);
      if (!cleanText) return;
      let changed = false;
      const updatedChat = (currentRoom.chat || []).map((msg) => {
        if (msg.id !== action.messageId) return msg;
        if (msg.senderId !== action.senderId || msg.type === 'gif') return msg;
        if (msg.text === cleanText) return msg;
        changed = true;
        return {
          ...msg,
          text: cleanText,
          mentions: extractMentionsFromText(cleanText, currentRoom.members || []),
          editedAt: Date.now()
        };
      });
      if (changed) {
        broadcastRoomState({ ...currentRoom, chat: updatedChat });
      }
    } else if (action.type === 'REACT_CHAT_MESSAGE') {
      if (!action.messageId || !action.emoji || !action.userId) return;
      let changed = false;
      const reactorName = String(
        (currentRoom.members || []).find((m) => m.id === action.userId)?.name || action.userName || 'Convidado'
      ).slice(0, 32);
      const updatedChat = (currentRoom.chat || []).map((msg) => {
        if (msg.id !== action.messageId) return msg;
        changed = true;
        const prevReactions = { ...(msg.reactions || {}) };
        const currentList = Array.isArray(prevReactions[action.emoji]) ? [...prevReactions[action.emoji]] : [];
        const existingIdx = currentList.findIndex((u) => u.id === action.userId);
        if (existingIdx >= 0) {
          currentList.splice(existingIdx, 1);
        } else {
          currentList.push({ id: action.userId, name: reactorName });
        }
        if (currentList.length === 0) {
          delete prevReactions[action.emoji];
        } else {
          prevReactions[action.emoji] = currentList;
        }
        return { ...msg, reactions: prevReactions };
      });
      if (changed) {
        broadcastRoomState({ ...currentRoom, chat: updatedChat });
      }
    } else if (action.type === 'DELETE_CHAT_MESSAGE') {
      if (!action.messageId || !action.senderId) return;
      const target = (currentRoom.chat || []).find((msg) => msg.id === action.messageId);
      if (!target || target.senderId !== action.senderId) return;
      broadcastRoomState({
        ...currentRoom,
        chat: (currentRoom.chat || []).filter((msg) => msg.id !== action.messageId)
      });
    } else if (action.type === 'TRIGGER_PARTY_EFFECT') {
      if (!action.senderId || !action.effectType) return;
      const validEffect = PARTY_EFFECT_TYPES.some((item) => item.id === action.effectType);
      if (!validEffect) return;
      const sender = (currentRoom.members || []).find((member) => member.id === action.senderId);
      const effectId = action.effectId || `fx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      broadcastRoomState({
        ...currentRoom,
        partyScores: incrementPartyScore(currentRoom, action.senderId, PARTY_SCORE_POINTS.PARTY_EFFECT, 'celebrations'),
        partyEffect: {
          id: effectId,
          type: action.effectType,
          senderId: action.senderId,
          senderName: String(sender?.name || action.senderName || 'Convidado').slice(0, 32),
          createdAt: Date.now()
        }
      });
    }
  };

  // 4. Busca de músicas no YouTube Music (ou busca automática de dados reais se colou link direto)
  useEffect(() => {
    const query = searchQuery.trim();
    const extractedId = extractYouTubeId(query);

    // Se o usuário colou um link do YouTube, busca imediatamente os dados e o título real do vídeo
    if (extractedId) {
      let isCancelled = false;
      setIsSearching(true);
      fetchYouTubeVideoDetails(extractedId).then((videoDetails) => {
        if (!isCancelled && videoDetails) {
          setSearchResults([videoDetails]);
          setIsSearching(false);
        }
      }).catch(() => {
        if (!isCancelled) setIsSearching(false);
      });
      return () => {
        isCancelled = true;
      };
    }

    if (!query) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(Array.isArray(data) ? data : []);
        } else {
          setSearchResults([]);
        }
      } catch (err) {
        console.error('Erro ao buscar no YT Music:', err);
      } finally {
        setIsSearching(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Sugestões automáticas de músicas parecidas com a faixa atual (exibidas na busca antes de pesquisar)
  useEffect(() => {
    const currentVideoId = roomState?.playback?.videoId;
    const rawArtist = roomState?.playback?.artist;
    const rawTitle = roomState?.playback?.title;

    if (!inRoom || !currentVideoId) {
      setSuggestedTracks([]);
      setIsLoadingSuggestions(false);
      return;
    }

    let isCancelled = false;
    const artist = cleanArtistName(rawArtist || '');
    const title = cleanTrackTitle(rawTitle || '');
    const suggestionQuery = artist ? `${artist} ${title}` : title;
    if (!suggestionQuery.trim()) {
      setSuggestedTracks([]);
      return;
    }

    async function fetchSuggestions() {
      setIsLoadingSuggestions(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(suggestionQuery)}`);
        if (!res.ok) throw new Error('Falha ao buscar sugestões');
        const data = await res.json();
        if (isCancelled) return;
        const filtered = (Array.isArray(data) ? data : [])
          .filter((item) => item?.videoId && item.videoId !== currentVideoId)
          .slice(0, 8);
        setSuggestedTracks(filtered);
      } catch {
        if (!isCancelled) setSuggestedTracks([]);
      } finally {
        if (!isCancelled) setIsLoadingSuggestions(false);
      }
    }

    fetchSuggestions();
    return () => {
      isCancelled = true;
    };
  }, [inRoom, roomState?.playback?.videoId]);

  useEffect(() => {
    const query = gifSearchQuery.trim();
    if ((!showGifInput && !showAvatarTenorModal) || query.length < 2) {
      setGifResults([]);
      setIsSearchingGifs(false);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearchingGifs(true);
      try {
        const response = await fetch(`/api/tenor-gifs?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Falha ao buscar GIFs.');
        setGifResults(Array.isArray(data.results) ? data.results : []);
      } catch (error) {
        if (error.name !== 'AbortError') {
          setGifResults([]);
          setChatError(error.message || 'Não foi possível buscar GIFs agora.');
        }
      } finally {
        if (!controller.signal.aborted) setIsSearchingGifs(false);
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [gifSearchQuery, showGifInput, showAvatarTenorModal]);

  // 5. Busca automática da Letra Sincronizada (BetterLyrics style via LRCLIB) sempre que a música muda
  useEffect(() => {
    const currentVideoId = roomState?.playback?.videoId;
    const rawTitle = roomState?.playback?.title;
    const rawArtist = roomState?.playback?.artist;

    setLyricsOffset(0);
    setTranslationData((prev) => ({
      ...prev,
      videoId: currentVideoId || null,
      loading: false,
      synced: [],
      plain: '',
      error: null
    }));

    if (!currentVideoId || !rawTitle) {
      setLyricsData({ videoId: null, loading: false, synced: [], plain: '', error: null });
      return;
    }

    let isCancelled = false;

    async function fetchSyncedLyrics() {
      setLyricsData({ videoId: currentVideoId, loading: true, synced: [], plain: '', error: null });

      // Limpeza rigorosa de sufixos do YouTube que poluem o título
      const cleanTitle = rawTitle
        .replace(/\(.*?\)|\[.*?\]/g, '') // Remove parênteses e colchetes e o conteúdo dentro
        .replace(/official\s*(music\s*)?video|visualizer|audio|lyrics|lyric\s*video|hd|hq|4k|remix|live/gi, '')
        .replace(/[-–—]/g, ' ')
        .trim();

      const cleanArtist = (rawArtist || '')
        .replace(/- Topic/gi, '')
        .replace(/vevo/gi, '')
        .replace(/[-–—]/g, ' ')
        .trim();

      try {
        // Tentativa 1: Busca estruturada exata usando track_name e artist_name
        const exactParams = new URLSearchParams({
          track_name: cleanTitle,
          artist_name: cleanArtist
        });

        let response = await fetch(`https://lrclib.net/api/get?${exactParams.toString()}`);
        let bestMatch = null;

        if (response.ok) {
          bestMatch = await response.json();
        }

        // Se a busca exata falhar, tenta a busca geral por texto inteligente
        if (!bestMatch || (!bestMatch.syncedLyrics && !bestMatch.plainLyrics)) {
          const generalParams = new URLSearchParams({
            q: `${cleanArtist} ${cleanTitle}`.trim()
          });
          const searchResponse = await fetch(`https://lrclib.net/api/search?${generalParams.toString()}`);
          if (searchResponse.ok) {
            const results = await searchResponse.json();
            if (results && results.length > 0) {
              // Filtra o resultado que melhor se aproxima do artista correto
              bestMatch = results.find(
                (item) =>
                  item.artistName &&
                  item.artistName.toLowerCase().includes(cleanArtist.toLowerCase().split(' ')[0])
              ) || results[0];
            }
          }
        }

        if (isCancelled) return;

        if (bestMatch && (bestMatch.syncedLyrics || bestMatch.plainLyrics)) {
          if (bestMatch.syncedLyrics) {
            const parsedLines = parseSyncedLyrics(bestMatch.syncedLyrics);
            setLyricsData({
              videoId: currentVideoId,
              loading: false,
              synced: parsedLines,
              plain: bestMatch.plainLyrics || '',
              error: null
            });
          } else {
            setLyricsData({
              videoId: currentVideoId,
              loading: false,
              synced: [],
              plain: bestMatch.plainLyrics,
              error: null
            });
          }
        } else {
          setLyricsData({
            videoId: currentVideoId,
            loading: false,
            synced: [],
            plain: '',
            error: `Não encontramos a letra exata para "${cleanTitle}" de ${cleanArtist}.`
          });
        }
      } catch {
        if (!isCancelled) {
          setLyricsData({
            videoId: currentVideoId,
            loading: false,
            synced: [],
            plain: '',
            error: 'Erro de conexão ao buscar a letra.'
          });
        }
      }
    }

    fetchSyncedLyrics();
    return () => {
      isCancelled = true;
    };
  }, [roomState?.playback?.videoId]);

  // 5b. Tradução das Letras obtidas do BetterLyrics (ativada pelo botão de Traduzir na aba Letras)
  useEffect(() => {
    const currentVideoId = roomState?.playback?.videoId;
    if (
      !showTranslatedLyrics ||
      !currentVideoId ||
      lyricsData.loading ||
      lyricsData.videoId !== currentVideoId ||
      (!lyricsData.synced.length && !lyricsData.plain)
    ) {
      if (!showTranslatedLyrics) {
        setTranslationData((prev) => ({ ...prev, loading: false }));
      }
      return;
    }

    let isCancelled = false;

    async function doTranslateLyrics() {
      setTranslationData((prev) => ({
        ...prev,
        videoId: currentVideoId,
        loading: true,
        synced: [],
        plain: '',
        error: null
      }));
      try {
        if (lyricsData.synced.length > 0) {
          const translated = await translateSyncedLyrics(
            lyricsData.synced,
            translationData.targetLang,
            currentVideoId
          );
          if (isCancelled) return;
          setTranslationData((prev) => ({
            ...prev,
            videoId: currentVideoId,
            loading: false,
            synced: translated,
            plain: '',
            error: null
          }));
        } else if (lyricsData.plain) {
          const translatedPlain = await translatePlainLyrics(
            lyricsData.plain,
            translationData.targetLang,
            currentVideoId
          );
          if (isCancelled) return;
          setTranslationData((prev) => ({
            ...prev,
            videoId: currentVideoId,
            loading: false,
            synced: [],
            plain: translatedPlain,
            error: null
          }));
        }
      } catch {
        if (!isCancelled) {
          setTranslationData((prev) => ({
            ...prev,
            videoId: currentVideoId,
            loading: false,
            synced: [],
            plain: '',
            error: 'Não foi possível traduzir a letra no momento.'
          }));
        }
      }
    }

    doTranslateLyrics();

    return () => {
      isCancelled = true;
    };
  }, [showTranslatedLyrics, roomState?.playback?.videoId, lyricsData.videoId, lyricsData.loading, lyricsData.synced, lyricsData.plain, translationData.targetLang]);

  // 6. Inicializa ou atualiza o Player do YouTube quando há uma música ativa na sala
  useEffect(() => {
    if (!inRoom || !roomState || (!isHost && !audioUnlocked)) return;

    const initPlayer = () => {
      if (!window.YT || !window.YT.Player) {
        setTimeout(initPlayer, 200);
        return;
      }

      const playerDiv = document.getElementById('yt-music-player');
      if (!playerDiv) {
        setTimeout(initPlayer, 200);
        return;
      }

      if (playerRef.current && playerControlsHostModeRef.current !== null && playerControlsHostModeRef.current !== isHostRef.current) {
        try {
          playerRef.current.destroy();
        } catch {}
        playerRef.current = null;
      }

      if (!playerRef.current) {
        playerControlsHostModeRef.current = isHostRef.current;
        playerRef.current = new window.YT.Player('yt-music-player', {
          height: '100%',
          width: '100%',
          videoId: roomStateRef.current?.playback?.videoId || '',
          playerVars: {
            autoplay: 1,
            controls: isHostRef.current ? 1 : 0,
            disablekb: isHostRef.current ? 0 : 1,
            enablejsapi: 1,
            playsinline: 1,
            modestbranding: 1,
            rel: 0,
            origin: window.location.origin
          },
          events: {
            onReady: (event) => {
              event.target.setVolume(volumeRef.current);
              if (roomStateRef.current?.playback?.videoId) {
                lastHostVideoIdRef.current = roomStateRef.current.playback.videoId;
                manualSyncPendingRef.current = false;
                syncGuestPlayerWithRoom(event.target, roomStateRef.current);
              }
            },
            onStateChange: (event) => {
              // YouTube Player State 0 = ENDED
              if (event.data === window.YT.PlayerState.ENDED) {
                if (isCoordinatorRef.current) {
                  handleSkipNextRef.current();
                }
                return;
              }

              // Se o administrador avançou/retrocedeu pela barra nativa do YouTube (somente quando PLAYING ou PAUSED, nunca em BUFFERING)
              if (
                isHostRef.current &&
                (event.data === window.YT.PlayerState.PLAYING || event.data === window.YT.PlayerState.PAUSED)
              ) {
                const currentRoom = roomStateRef.current;
                const now = Date.now();
                const isRecentlyLoaded = now - loadingVideoRef.current.at < 2200;
                const curr = event.target?.getCurrentTime?.() || 0;
                if (currentRoom?.playback?.videoId && !isRecentlyLoaded) {
                  lastHostVideoIdRef.current = currentRoom.playback.videoId;
                  const elapsed = currentRoom.playback.isPlaying && event.data !== window.YT.PlayerState.PAUSED
                    ? Math.max(0, (now - (currentRoom.playback.updatedAt || now)) / 1000)
                    : 0;
                  const expectedPos = (Number(currentRoom.playback.trackPosition) || 0) + elapsed;
                  const isNowPlaying = event.data === window.YT.PlayerState.PLAYING;
                  const playStateChanged = isNowPlaying !== Boolean(currentRoom.playback.isPlaying);
                  if (Math.abs(curr - expectedPos) > 1.5 || playStateChanged) {
                    lastHostTimeRef.current = curr;
                    lastHostCheckAtRef.current = now;
                    setLocalProgress(curr);
                    broadcastRoomState({
                      ...currentRoom,
                      playback: {
                        ...currentRoom.playback,
                        trackPosition: curr,
                        isPlaying: isNowPlaying,
                        updatedAt: now,
                        lastSeekAt: Math.abs(curr - expectedPos) > 1.5 ? now : currentRoom.playback.lastSeekAt
                      }
                    });
                  }
                }
              }

              // Recupera pausa local do iframe para convidados sem mudar o estado compartilhado da party.
              if (event.data === window.YT.PlayerState.PAUSED && !isHostRef.current) {
                const sharedPlayback = roomStateRef.current?.playback;
                if (sharedPlayback?.isPlaying) {
                  setTimeout(() => {
                    if (roomStateRef.current?.playback?.isPlaying && playerRef.current?.getPlayerState?.() === window.YT.PlayerState.PAUSED) {
                      playerRef.current?.playVideo();
                    }
                  }, 400);
                }
              }
            },
            onError: (err) => {
              console.warn('YouTube Player onError:', err);
              if (isCoordinatorRef.current) {
                handleSkipNextRef.current();
              }
            }
          }
        });
      }
    };

    if (roomState.playback?.videoId) {
      initPlayer();
    }
  }, [inRoom, audioUnlocked, isHost, roomState?.playback?.videoId]);

  // Calcula a posição esperada da música compensando diferenças de relógio entre dispositivos
  const computePlaybackTargetPosition = (playback) => {
    if (!playback) return 0;
    const basePos = Number(playback.trackPosition) || 0;
    if (!playback.isPlaying) return Math.max(0, basePos);
    const now = Date.now();
    // Para convidados, usa o horário local em que o snapshot foi recebido para evitar clock skew entre PCs
    const referenceTime =
      !isHostRef.current &&
      playbackReceivedAtRef.current.updatedAt === playback.updatedAt &&
      playbackReceivedAtRef.current.localTime > 0
        ? playbackReceivedAtRef.current.localTime
        : (playback.updatedAt || now);
    const elapsedSeconds = Math.max(0, Math.min(3600, (now - referenceTime) / 1000));
    return Math.max(0, basePos + elapsedSeconds);
  };

  // 7. Sincronização de vídeo e Drift Correction (sem causar loop/repetição de trechos ou travamentos)
  const syncGuestPlayerWithRoom = (player, state, { force = false } = {}) => {
    if (!player || typeof player.getCurrentTime !== 'function') return;

    const { videoId, isPlaying, lastSeekAt } = state.playback;
    if (!videoId) {
      player.stopVideo?.();
      return;
    }

    const now = Date.now();
    const targetTime = computePlaybackTargetPosition(state.playback);
    const loadedVideoUrl = player.getVideoUrl ? player.getVideoUrl() : '';
    const isDifferentVideo = !loadedVideoUrl || !loadedVideoUrl.includes(videoId);

    if (isDifferentVideo || force) {
      const alreadyLoadingSameVideo =
        !force &&
        loadingVideoRef.current.videoId === videoId &&
        now - loadingVideoRef.current.at < 2500;
      if (alreadyLoadingSameVideo) return;

      loadingVideoRef.current = { videoId, at: now };
      lastGuestAutoSeekAtRef.current = now;
      if (typeof player.loadVideoById === 'function' && typeof player.cueVideoById === 'function') {
        const loadMethod = isPlaying ? player.loadVideoById : player.cueVideoById;
        loadMethod.call(player, { videoId, startSeconds: targetTime });
        if (isPlaying) player.playVideo?.();
      } else if (typeof player.loadVideoById === 'function') {
        player.loadVideoById(videoId, targetTime);
      }
      setLocalProgress(targetTime);
      if (isHostRef.current) {
        lastHostTimeRef.current = targetTime;
        lastHostCheckAtRef.current = now;
      }
      return;
    }

    const playerState = typeof player.getPlayerState === 'function' ? player.getPlayerState() : -1;
    const isBufferingOrLoading =
      playerState === 3 || // BUFFERING
      playerState === -1 || // UNSTARTED
      now - loadingVideoRef.current.at < 2500;

    if (!isBufferingOrLoading) {
      const currentLocalTime = player.getCurrentTime() || 0;
      const drift = Math.abs(currentLocalTime - targetTime);
      const isExplicitHostSeek = Boolean(lastSeekAt && now - lastSeekAt < 3500);
      const canAutoSeek = isExplicitHostSeek || now - lastGuestAutoSeekAtRef.current > 4500;
      const driftThreshold = isExplicitHostSeek ? 1.1 : 2.8;

      if (drift > driftThreshold && canAutoSeek) {
        lastGuestAutoSeekAtRef.current = now;
        if (typeof player.seekTo === 'function') {
          player.seekTo(targetTime, true);
        }
        setLocalProgress(targetTime);
        if (isHostRef.current) {
          lastHostTimeRef.current = targetTime;
          lastHostCheckAtRef.current = now;
        }
      }
    }

    if (typeof player.getPlayerState === 'function') {
      if (isPlaying && playerState !== 1 && playerState !== 3) {
        player.playVideo();
      } else if (!isPlaying && playerState !== 2 && playerState !== 5) {
        player.pauseVideo();
      }
    }
  };

  // Quando o anfitrião clicar em "Sincronizar Player", força a sincronização imediata em todos os convidados
  useEffect(() => {
    const syncNonce = roomState?.playback?.syncNonce;
    if (!inRoom || !syncNonce || syncNonce <= lastHandledSyncNonceRef.current) return;
    lastHandledSyncNonceRef.current = syncNonce;

    if (!isHostRef.current && roomState?.playback?.videoId) {
      setIsResyncingPlayer(true);
      setSyncStatusMsg('Sincronizado pelo anfitrião!');
      if (playerRef.current) {
        syncGuestPlayerWithRoom(playerRef.current, roomState, { force: true });
      } else {
        manualSyncPendingRef.current = true;
      }
      const timer = window.setTimeout(() => {
        setIsResyncingPlayer(false);
        setSyncStatusMsg('');
      }, 2200);
      return () => window.clearTimeout(timer);
    }
  }, [inRoom, roomState?.playback?.syncNonce]);

  // Dispara animações de festa (balões, fogos, confetes e itens) sincronizadas para todos na sala
  useEffect(() => {
    const effect = roomState?.partyEffect;
    if (!inRoom || !effect?.id || effect.id === lastPlayedEffectIdRef.current) return;
    lastPlayedEffectIdRef.current = effect.id;
    // Ignora efeitos antigos (> 10s) ao entrar na sala
    if (effect.createdAt && Date.now() - effect.createdAt > 10000) return;

    const seedBase = effect.createdAt || Date.now();
    const particles = buildPartyEffectParticles(effect.type, seedBase);
    const activeEntry = {
      id: effect.id,
      type: effect.type,
      senderName: effect.senderName || 'Alguém',
      particles
    };
    setActivePartyEffects((prev) => [...prev.slice(-3), activeEntry]);

    window.setTimeout(() => {
      setActivePartyEffects((prev) => prev.filter((item) => item.id !== effect.id));
    }, 5200);
  }, [inRoom, roomState?.partyEffect?.id]);

  useEffect(() => {
    if (!inRoom) return;
    const recoverPlayback = () => {
      if (document.visibilityState === 'hidden') return;
      const currentRoom = roomStateRef.current;
      const player = playerRef.current;
      if (!currentRoom?.playback?.isPlaying || !player || isHostRef.current) return;
      syncGuestPlayerWithRoom(player, currentRoom);
    };
    document.addEventListener('visibilitychange', recoverPlayback);
    window.addEventListener('pageshow', recoverPlayback);
    window.addEventListener('focus', recoverPlayback);
    return () => {
      document.removeEventListener('visibilitychange', recoverPlayback);
      window.removeEventListener('pageshow', recoverPlayback);
      window.removeEventListener('focus', recoverPlayback);
    };
  }, [inRoom]);

  useEffect(() => {
    if (!inRoom || !roomState || !playerRef.current) return;
    if (!roomState.playback.videoId) {
      playerRef.current.stopVideo?.();
      return;
    }
    if (!isCoordinatorRef.current) {
      syncGuestPlayerWithRoom(playerRef.current, roomState);
    }
  }, [roomState?.playback?.videoId, roomState?.playback?.isPlaying, roomState?.playback?.trackPosition, roomState?.playback?.updatedAt]);

  useEffect(() => {
    const mediaSession = navigator.mediaSession;
    if (!mediaSession || !roomState?.playback?.videoId) return;
    if ('MediaMetadata' in window) {
      mediaSession.metadata = new window.MediaMetadata({
        title: roomState.playback.title || 'Party Together',
        artist: roomState.playback.artist || roomState.roomName,
        artwork: roomState.playback.thumbnail ? [{ src: roomState.playback.thumbnail, sizes: '512x512', type: 'image/jpeg' }] : []
      });
    }
    try { mediaSession.playbackState = roomState.playback.isPlaying ? 'playing' : 'paused'; } catch {}
    try { mediaSession.setActionHandler('play', () => { if (isHostRef.current) handleTogglePlay(); }); } catch {}
    try { mediaSession.setActionHandler('pause', () => { if (isHostRef.current && roomStateRef.current?.playback?.isPlaying) handleTogglePlay(); }); } catch {}
    try { mediaSession.setActionHandler('nexttrack', () => { if (isHostRef.current) handleSkipNextRef.current(); }); } catch {}
    return () => {
      for (const action of ['play', 'pause', 'nexttrack']) {
        try { mediaSession.setActionHandler(action, null); } catch {}
      }
    };
  }, [roomState?.playback?.videoId, roomState?.playback?.title, roomState?.playback?.artist, roomState?.playback?.thumbnail, roomState?.playback?.isPlaying]);

  // 8. Loop de alta precisão (250ms) para acompanhar a letra + detecção de seek na barra do YouTube + timer de votação (30s)
  useEffect(() => {
    if (!inRoom) return;

    let lastHeartbeatSecond = -1;
    const interval = setInterval(() => {
      const currentRoom = roomStateRef.current;
      if (currentRoom?.playback?.videoId && currentRoom.playback.skipTimerEndsAt) {
        const remainingMs = currentRoom.playback.skipTimerEndsAt - Date.now();
        const remainingSec = Math.max(0, Math.ceil(remainingMs / 1000));
        setSkipCountdownSeconds((prev) => (prev !== remainingSec ? remainingSec : prev));

        if (remainingMs <= 0 && isCoordinatorRef.current) {
          const majority = getMajorityCount((currentRoom.members || []).length || 1);
          const votes = (currentRoom.playback.skipVoters || []).length;
          if (votes >= majority) {
            setSkipCountdownSeconds(0);
            handleSkipNextRef.current();
            return;
          }
        }
      } else {
        setSkipCountdownSeconds((prev) => (prev !== 0 ? 0 : prev));
      }

      const player = playerRef.current;
      if (player && typeof player.getCurrentTime === 'function') {
        const curr = player.getCurrentTime() || 0;
        const dur = player.getDuration() || 0;
        if (Date.now() - lastPlayerUiUpdateRef.current >= 500) {
          lastPlayerUiUpdateRef.current = Date.now();
          setLocalProgress((prev) => (Math.abs(prev - curr) >= 0.15 ? curr : prev));
          setDuration((prev) => (prev !== dur ? dur : prev));
        }

        if (!currentRoom) return;

        // Para convidados: corrige drift a cada 6s. Para o coordenador/anfitrião: detecta travamentos, fim da música e (se anfitrião) seek na barra do YouTube.
        if (currentRoom.playback?.videoId) {
          const now = Date.now();
          const playerState = typeof player.getPlayerState === 'function' ? player.getPlayerState() : -1;

          if (!isCoordinatorRef.current) {
            if (now - lastGuestSyncAtRef.current >= 6000) {
              lastGuestSyncAtRef.current = now;
              syncGuestPlayerWithRoom(player, currentRoom);
            }
          } else {
            lastHostVideoIdRef.current = currentRoom.playback.videoId;

            // 1. Se o player já reportou ENDED (0), avança imediatamente
            if (playerState === 0) {
              handleSkipNextRef.current();
              return;
            }

            // 2. Detecção segura de término de faixa (mesmo se o evento ENDED atrasar ou travar nos segundos finais)
            if (dur > 5 && curr >= dur - 0.8 && currentRoom.playback.isPlaying) {
              handleSkipNextRef.current();
              return;
            }

            // 3. Monitor de travamento (stall) para o Coordenador: evita música travada ou que nunca termina
            const tracker = hostStallTrackerRef.current;
            if (tracker.videoId !== currentRoom.playback.videoId) {
              hostStallTrackerRef.current = {
                videoId: currentRoom.playback.videoId,
                lastTime: curr,
                lastMovedAt: now,
                recoveryTriedAt: 0
              };
            } else if (currentRoom.playback.isPlaying && (playerState === 1 || playerState === 3)) {
              if (Math.abs(curr - tracker.lastTime) >= 0.1) {
                tracker.lastTime = curr;
                tracker.lastMovedAt = now;
              } else {
                const stalledMs = now - tracker.lastMovedAt;
                if (dur > 5 && curr >= dur - 2.5 && stalledMs > 2000) {
                  handleSkipNextRef.current();
                  return;
                }
                if (stalledMs > 12000 && now - tracker.recoveryTriedAt > 15000 && now - loadingVideoRef.current.at > 4000) {
                  tracker.recoveryTriedAt = now;
                  try {
                    player.seekTo?.(curr + 0.1, true);
                    player.playVideo?.();
                  } catch {}
                }
              }
            }

            // 4. Se o anfitrião moveu a barra do YouTube (somente quando realmente tocando e não durante carregamento/buffering)
            const isRecentlyLoaded = now - loadingVideoRef.current.at < 2500;
            if (isHostRef.current && playerState === 1 && !isRecentlyLoaded) {
              const elapsed = currentRoom.playback.isPlaying
                ? Math.max(0, (now - (currentRoom.playback.updatedAt || now)) / 1000)
                : 0;
              const expectedPos = (Number(currentRoom.playback.trackPosition) || 0) + elapsed;
              const timeJump = Math.abs(curr - expectedPos);

              if (timeJump > 1.8 && curr < (dur || 999999) - 1.0) {
                lastHostTimeRef.current = curr;
                lastHostCheckAtRef.current = now;
                setLocalProgress(curr);
                broadcastRoomState({
                  ...currentRoom,
                  playback: {
                    ...currentRoom.playback,
                    trackPosition: curr,
                    updatedAt: now,
                    lastSeekAt: now
                  }
                });
                return;
              }
            }
          }
        }

        const currentWholeSec = Math.floor(curr);
        const hostPlayerState = typeof player.getPlayerState === 'function' ? player.getPlayerState() : -1;
        if (
          isCoordinatorRef.current &&
          currentRoom.playback.isPlaying &&
          hostPlayerState === 1 &&
          Date.now() - loadingVideoRef.current.at > 2500 &&
          currentWholeSec > 0 &&
          currentWholeSec % 6 === 0 &&
          currentWholeSec !== lastHeartbeatSecond
        ) {
          lastHeartbeatSecond = currentWholeSec;
          broadcastRoomState({
            ...currentRoom,
            playback: {
              ...currentRoom.playback,
              trackPosition: curr,
              updatedAt: Date.now()
            }
          });
        }
      }
    }, 250);

    return () => clearInterval(interval);
  }, [inRoom]);

  // Calcula qual verso da letra está ativo neste exato momento
  const activeLyricIndex = React.useMemo(() => {
    if (!lyricsData.synced.length) return -1;
    const targetTime = localProgress + 0.25 + lyricsOffset;
    let low = 0;
    let high = lyricsData.synced.length - 1;
    let activeIndex = -1;
    while (low <= high) {
      const middle = (low + high) >> 1;
      if (lyricsData.synced[middle].time <= targetTime) {
        activeIndex = middle;
        low = middle + 1;
      } else {
        high = middle - 1;
      }
    }
    return activeIndex;
  }, [lyricsData.synced, localProgress, lyricsOffset]);

  // Smoothly scroll only the lyrics viewport; cancel the previous movement on a new line.
  useEffect(() => {
    const container = lyricsContainerRef.current;
    const activeLine = activeLyricRef.current;
    if (lyricScrollFrameRef.current) cancelAnimationFrame(lyricScrollFrameRef.current);
    lyricScrollFrameRef.current = null;
    if (activeTab !== 'lyrics' || activeLyricIndex < 0 || !container || !activeLine) return;

    const containerRect = container.getBoundingClientRect();
    const lineRect = activeLine.getBoundingClientRect();
    const lineCenter = lineRect.top - containerRect.top + container.scrollTop + lineRect.height / 2;
    const targetScrollTop = Math.max(0, Math.min(
      container.scrollHeight - container.clientHeight,
      lineCenter - container.clientHeight * 0.37
    ));
    const startScrollTop = container.scrollTop;
    const scrollDistance = targetScrollTop - startScrollTop;
    if (Math.abs(scrollDistance) < 1) return;

    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : 750;
    let startTime = null;
    const animateScroll = (now) => {
      if (startTime === null) startTime = now;
      const progress = Math.min(1, (now - startTime) / duration);
      container.scrollTop = startScrollTop + scrollDistance * betterLyricsScrollEase(progress);
      if (progress < 1) lyricScrollFrameRef.current = requestAnimationFrame(animateScroll);
      else lyricScrollFrameRef.current = null;
    };
    lyricScrollFrameRef.current = requestAnimationFrame(animateScroll);

    return () => {
      if (lyricScrollFrameRef.current) cancelAnimationFrame(lyricScrollFrameRef.current);
      lyricScrollFrameRef.current = null;
    };
  }, [activeLyricIndex, activeTab, showTranslatedLyrics, translationData.synced, lyricsData.synced]);

  const lastKnownChatIdRef = useRef(null);

  const scrollChatToBottom = useCallback((behavior = 'smooth') => {
    const container = chatMessagesContainerRef.current;
    if (!container) return;
    if (behavior === 'auto' || behavior === 'instant') {
      container.scrollTop = container.scrollHeight;
    } else {
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    }
    isChatAtBottomRef.current = true;
    setIsChatAtBottom(true);
    setHasNewMessagesBelow(false);
  }, []);

  const handleChatScroll = useCallback(() => {
    const container = chatMessagesContainerRef.current;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    const atBottom = scrollHeight - scrollTop - clientHeight <= 60;
    isChatAtBottomRef.current = atBottom;
    setIsChatAtBottom(atBottom);
    if (atBottom) {
      setHasNewMessagesBelow(false);
    }
  }, []);

  // Controla o scroll do chat: se estiver no fim das mensagens (ou se foi você quem enviou),
  // desce automaticamente quando chegar nova mensagem sem forçar rolagem se o usuário subiu para ler
  useEffect(() => {
    const container = chatMessagesContainerRef.current;
    const chatList = roomState?.chat || [];
    const latestMsg = chatList.length > 0 ? chatList[chatList.length - 1] : null;
    const latestMsgId = latestMsg ? latestMsg.id : null;

    const tabJustOpened = activeTab === 'chat' && prevActiveTabRef.current !== 'chat';
    prevActiveTabRef.current = activeTab;

    if (activeTab !== 'chat') {
      return;
    }

    if (!container) return;

    // Ao alternar para a aba do chat, rola imediatamente para o final
    if (tabJustOpened) {
      container.scrollTop = container.scrollHeight;
      isChatAtBottomRef.current = true;
      setIsChatAtBottom(true);
      setHasNewMessagesBelow(false);
      lastScrolledChatIdRef.current = latestMsgId;
      return;
    }

    // Se chegou uma nova mensagem
    if (latestMsgId && latestMsgId !== lastScrolledChatIdRef.current) {
      const isSentByMe = latestMsg.senderId === userId;
      const wasAtBottom = isChatAtBottomRef.current;

      lastScrolledChatIdRef.current = latestMsgId;

      if (wasAtBottom || isSentByMe) {
        requestAnimationFrame(() => {
          if (chatMessagesContainerRef.current) {
            chatMessagesContainerRef.current.scrollTo({
              top: chatMessagesContainerRef.current.scrollHeight,
              behavior: 'smooth'
            });
            isChatAtBottomRef.current = true;
            setIsChatAtBottom(true);
            setHasNewMessagesBelow(false);
          }
        });
      } else {
        setHasNewMessagesBelow(true);
      }
    }
  }, [roomState?.chat, activeTab, userId]);

  // Alerta sonoro e selo de notificação de novas mensagens no chat
  useEffect(() => {
    const chatList = roomState?.chat || [];
    if (chatList.length === 0) return;

    const latestMsg = chatList[chatList.length - 1];
    if (!lastKnownChatIdRef.current) {
      // Primeira carga das mensagens existentes na sala: apenas memoriza
      lastKnownChatIdRef.current = latestMsg.id;
      return;
    }

    if (lastKnownChatIdRef.current !== latestMsg.id) {
      lastKnownChatIdRef.current = latestMsg.id;

      // Se a mensagem veio de outro usuário
      if (latestMsg.senderId !== userId) {
        const isMentioned = isMessageMentioningUser(latestMsg, userId, username);
        if (!isChatMuted) {
          if (isMentioned) {
            playChatMentionChime();
          } else {
            playChatMessageChime();
          }
        }
        if (activeTab !== 'chat') {
          setUnreadChatCount((count) => count + 1);
          if (isMentioned) {
            setUnreadMentionCount((count) => count + 1);
          }
        }
      }
    }
  }, [roomState?.chat, activeTab, userId, username, isChatMuted]);

  // Zera o selo de mensagens não lidas ao entrar na aba chat
  useEffect(() => {
    if (activeTab === 'chat') {
      setUnreadChatCount(0);
      setUnreadMentionCount(0);
    }
  }, [activeTab]);

  // Criar Sala como Anfitrião (Inicia com fila e player vazios para o usuário buscar)
  const handleCreateRoom = (e) => {
    e.preventDefault();
    if (!username.trim()) {
      setErrorMsg('Escolha o seu nome de usuário para continuar.');
      return;
    }

    const generatedRoomId = 'PT-' + Math.random().toString(36).substring(2, 6).toUpperCase();
    const nextJoinSessionId = `join_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    roomSessionIdRef.current = nextJoinSessionId;

    const newRoom = {
      roomId: generatedRoomId,
      roomName: roomNameInput.trim() || 'Sessão Party Together',
      roomDescription: roomDescriptionInput.trim().slice(0, 140),
      roomIcon: roomIconInput || null,
      pinCode: pinInput.trim() || '1234',
      hostId: userId,
      hostName: username.trim(),
      members: [
        {
          id: userId,
          name: username.trim(),
          avatar: userAvatar,
          isHost: true,
          joinSessionId: nextJoinSessionId,
          color: getAvailableChatColor([]),
          joinedAt: Date.now(),
          lastSeen: Date.now()
        }
      ],
      playback: {
        videoId: null,
        title: 'Nenhuma música tocando',
        artist: 'Busque uma música ao lado para começar a festa!',
        thumbnail: null,
        addedBy: null,
        isPlaying: false,
        trackPosition: 0,
        updatedAt: Date.now()
      },
      queue: [],
      playlist: [],
      chat: [],
      partyScores: {},
      partyScoresResetAt: Date.now(),
      createdAt: Date.now(),
      stateVersion: 0
    };

    roomRevisionRef.current = 0;
    joinedRoomConfirmedRef.current = true;
    setRoomBrokerIndex(null);
    rememberUserName(username.trim());

    const lastInfo = {
      roomId: generatedRoomId,
      roomName: newRoom.roomName,
      roomIcon: newRoom.roomIcon,
      pinCode: newRoom.pinCode,
      username: username.trim(),
      isHost: true
    };
    try {
      localStorage.setItem(`party_room_${generatedRoomId}`, JSON.stringify(newRoom));
      localStorage.setItem(`party_admin_room_${generatedRoomId}`, JSON.stringify({ roomId: generatedRoomId, hostId: userId, pinCode: newRoom.pinCode }));
      localStorage.setItem('party_last_room', JSON.stringify(lastInfo));
    } catch {}
    setLastRoomInfo(lastInfo);

    setRoomState(newRoom);
    setAudioUnlocked(true);
    setInRoom(true);
    setActiveTab('search');
    setErrorMsg('');
  };

  // Entrar numa Sala existente com Avatar Fofo Aleatório
  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!username.trim()) {
      setErrorMsg('Digite o seu nome para entrar na sala.');
      return;
    }

    const cleanCode = roomCodeInput.trim().toUpperCase();
    if (!cleanCode) {
      setErrorMsg('Digite o código da sala (ex.: PT-XXXX).');
      return;
    }

    setIsJoiningRoom(true);
    setErrorMsg('');

    try {
      const cleanCode = normalizeRoomCode(roomCodeInput);
      const wasPreviouslyExited = Boolean(localStorage.getItem(`party_exited_${cleanCode}`));

      const lookupResult = await lookupRoomState(cleanCode);

      if (!lookupResult) {
        setErrorMsg('Sala não encontrada! Verifique o código e certifique-se de que a sala está aberta.');
        setIsJoiningRoom(false);
        return;
      }

      const foundRoom = lookupResult.state;

      if (wasPreviouslyExited) {
        try {
          localStorage.removeItem(`party_exited_${cleanCode}`);
        } catch {}
      }

      if (foundRoom.pinCode && foundRoom.pinCode !== pinInput.trim()) {
        setErrorMsg('Código PIN incorreto para esta sala.');
        setIsJoiningRoom(false);
        return;
      }

      const cleanJoinName = username.trim();
      rememberUserName(cleanJoinName);

      // Verificação de Administrador (reconhece o admin mesmo retornando à sala)
      let isAdmin = foundRoom.hostId === userId;
      try {
        const storedAdmin = localStorage.getItem(`party_admin_room_${cleanCode}`);
        if (storedAdmin) {
          const parsed = JSON.parse(storedAdmin);
          if (parsed?.roomId === cleanCode) {
            const matchesHostName =
              (foundRoom.hostName && foundRoom.hostName.toLowerCase() === cleanJoinName.toLowerCase()) ||
              (foundRoom.hostNamesHistory || []).some((h) => h && h.toLowerCase() === cleanJoinName.toLowerCase());
            if (parsed.hostId === userId || matchesHostName || foundRoom.hostId === userId) {
              isAdmin = true;
            }
          }
        }
      } catch {}

      if (!isAdmin) {
        const matchesHostName =
          (foundRoom.hostName && foundRoom.hostName.toLowerCase() === cleanJoinName.toLowerCase()) ||
          (foundRoom.hostNamesHistory || []).some((h) => h && h.toLowerCase() === cleanJoinName.toLowerCase());
        if (matchesHostName && foundRoom.pinCode === pinInput.trim()) {
          isAdmin = true;
        }
      }

      const previousHostId = foundRoom.hostId;

      if (isAdmin) {
        foundRoom.hostId = userId;
        foundRoom.hostName = cleanJoinName;
        try {
          localStorage.setItem(`party_admin_room_${cleanCode}`, JSON.stringify({ roomId: cleanCode, hostId: userId, pinCode: foundRoom.pinCode }));
        } catch {}
      }

      // Procura perfil existente do usuário na sala para restaurar histórico de nomes, cor e avatar
      const matchMember = (m) =>
        m.id === userId ||
        (cleanJoinName && (
          (m.name && m.name.toLowerCase() === cleanJoinName.toLowerCase()) ||
          (m.namesHistory || []).some((n) => n && n.toLowerCase() === cleanJoinName.toLowerCase())
        ));

      const existingMember = (foundRoom.members || []).find(matchMember);
      const existingHistory = (foundRoom.memberHistory || []).find(matchMember);
      const previousProfile = existingMember || existingHistory;

      const restoredAvatar = userAvatar || previousProfile?.avatar || getRandomCuteAvatar(cleanJoinName);
      const restoredColor = previousProfile?.color || getAvailableChatColor(foundRoom.members || []);
      const mergedNamesHistory = Array.from(new Set([
        ...(previousProfile?.namesHistory || []),
        previousProfile?.name,
        cleanJoinName
      ].filter(Boolean)));

      const nextJoinSessionId = `join_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      roomSessionIdRef.current = nextJoinSessionId;

      const currentMemberRecord = {
        ...(previousProfile || {}),
        id: userId,
        name: cleanJoinName,
        namesHistory: mergedNamesHistory,
        avatar: restoredAvatar,
        color: restoredColor,
        isHost: isAdmin,
        joinSessionId: nextJoinSessionId,
        joinedAt: previousProfile?.joinedAt || Date.now(),
        lastSeen: Date.now()
      };

      const filteredMembers = (foundRoom.members || []).filter((m) => !matchMember(m));
      const updatedMembers = [...filteredMembers, currentMemberRecord];
      const updatedHistory = upsertMemberHistory(foundRoom.memberHistory || [], currentMemberRecord);

      const lastInfo = {
        roomId: cleanCode,
        roomName: foundRoom.roomName,
        roomIcon: foundRoom.roomIcon || null,
        pinCode: pinInput.trim() || foundRoom.pinCode,
        username: cleanJoinName,
        isHost: isAdmin
      };
      try {
        localStorage.setItem('party_last_room', JSON.stringify(lastInfo));
      } catch {}
      setLastRoomInfo(lastInfo);

      const now = Date.now();
      const prunedScores = pruneExpiredPartyScores(foundRoom, now);
      const scoreIdsToReset = [userId, previousProfile?.id];
      if (isAdmin) {
        scoreIdsToReset.push(previousHostId);
      }
      const nextPartyScores = resetPartyScores(prunedScores.partyScores, scoreIdsToReset);

      const updatedRoom = ensureMemberChatColors(ensureRoomPlaylist({
        ...foundRoom,
        chat: shouldClearReturnedCache ? [] : foundRoom.chat,
        queue: shouldClearReturnedCache ? [] : foundRoom.queue,
        playlist: shouldClearReturnedCache ? [] : foundRoom.playlist,
        partyScores: nextPartyScores,
        partyScoresResetAt: prunedScores.partyScoresResetAt,
        members: updatedMembers,
        memberHistory: updatedHistory,
        playback: reconcileSkipVotes(foundRoom.playback, updatedMembers),
        stateVersion: isAdmin ? (Number(foundRoom.stateVersion) || 0) + 1 : (Number(foundRoom.stateVersion) || 0)
      }));
      roomRevisionRef.current = Number(updatedRoom.stateVersion) || 0;
      joinedRoomConfirmedRef.current = isAdmin;
      setRoomBrokerIndex(lookupResult.brokerIndex);

      try {
        localStorage.setItem(`party_room_${cleanCode}`, JSON.stringify(updatedRoom));
      } catch {}

      if (wasPreviouslyExited) {
        if (isAdmin) {
          syncServiceRef.current?.broadcastState?.(updatedRoom);
        } else {
          syncServiceRef.current?.sendAction?.({ type: 'USER_RETURNED_CLEAR_CACHE', userId });
        }
      }

      setRoomState(updatedRoom);
      setInRoom(true);
      setErrorMsg('');
      setIsJoiningRoom(false);
    } catch (err) {
      console.error('Erro ao conectar à sala:', err);
      setErrorMsg('Falha ao conectar à sala. Tente novamente.');
      setIsJoiningRoom(false);
    }
  };

  // Controles do Anfitrião: Play / Pause
  const handleTogglePlay = () => {
    const currentRoom = roomStateRef.current;
    if (!isHostRef.current || !playerRef.current || !currentRoom?.playback?.videoId) return;
    const nextPlayingState = !currentRoom.playback.isPlaying;
    const currentPos = playerRef.current.getCurrentTime() || 0;

    if (nextPlayingState) {
      playerRef.current.playVideo();
    } else {
      playerRef.current.pauseVideo();
    }

    broadcastRoomState({
      ...currentRoom,
      playback: {
        ...currentRoom.playback,
        isPlaying: nextPlayingState,
        trackPosition: currentPos,
        updatedAt: Date.now()
      }
    });
  };

  const handleResyncPlayer = () => {
    const currentRoom = roomStateRef.current;
    const playback = currentRoom?.playback;
    if (!playback?.videoId || isResyncingPlayer) return;

    const now = Date.now();
    const player = playerRef.current;
    const hostCurrentTime =
      isHostRef.current && player && typeof player.getCurrentTime === 'function'
        ? player.getCurrentTime()
        : null;
    const targetPosition =
      isHostRef.current && Number.isFinite(hostCurrentTime) && hostCurrentTime >= 0
        ? hostCurrentTime
        : computePlaybackTargetPosition(playback);

    setIsResyncingPlayer(true);

    try {
      if (player?.loadVideoById && player?.cueVideoById) {
        loadingVideoRef.current = { videoId: playback.videoId, at: now };
        lastGuestAutoSeekAtRef.current = now;
        const loadMethod = playback.isPlaying ? player.loadVideoById : player.cueVideoById;
        loadMethod.call(player, { videoId: playback.videoId, startSeconds: targetPosition });
        if (playback.isPlaying) player.playVideo?.();
        setLocalProgress(targetPosition);
      } else {
        manualSyncPendingRef.current = true;
        if (!isHostRef.current) setAudioUnlocked(true);
      }
    } catch (error) {
      console.warn('Falha ao sincronizar o player local:', error);
      manualSyncPendingRef.current = true;
      if (!isHostRef.current) setAudioUnlocked(true);
    }

    // Quando o administrador clica em "Sincronizar Player", propaga imediatamente para TODOS na sala
    if (isHostRef.current) {
      lastHostTimeRef.current = targetPosition;
      lastHostCheckAtRef.current = now;
      hostStallTrackerRef.current = {
        videoId: playback.videoId,
        lastTime: targetPosition,
        lastMovedAt: now,
        recoveryTriedAt: 0
      };
      lastHandledSyncNonceRef.current = now;
      broadcastRoomState({
        ...currentRoom,
        playback: {
          ...playback,
          trackPosition: targetPosition,
          updatedAt: now,
          lastSeekAt: now,
          syncNonce: now,
          syncTriggeredBy: usernameRef.current || 'Anfitrião'
        }
      });
      setSyncStatusMsg('Sincronizado para todos!');
    } else {
      setSyncStatusMsg('Player sincronizado!');
    }

    window.setTimeout(() => {
      setIsResyncingPlayer(false);
      if (manualSyncPendingRef.current && playerRef.current && roomStateRef.current?.playback?.videoId) {
        manualSyncPendingRef.current = false;
        syncGuestPlayerWithRoom(playerRef.current, roomStateRef.current, { force: true });
      }
    }, 1200);
    window.setTimeout(() => {
      setSyncStatusMsg('');
    }, 2600);
  };

  // Controles do Anfitrião / Coordenador: Avançar para a próxima música da fila
  const handleSkipNext = () => {
    const currentRoom = ensureRoomPlaylist(roomStateRef.current);
    if (!isCoordinatorRef.current || !currentRoom) return;
    const finishedTrackId = currentRoom.playback?.playlistItemId || currentRoom.playback?.videoId;
    const now = Date.now();
    if (
      finishedTrackId &&
      lastAdvancedTrackRef.current?.id === finishedTrackId &&
      now - lastAdvancedTrackRef.current.at < 2500
    ) {
      return;
    }
    if (finishedTrackId) lastAdvancedTrackRef.current = { id: finishedTrackId, at: now };

    // Se a fila estiver vazia, apenas encerra a reprodução
    if (!currentRoom.queue || currentRoom.queue.length === 0) {
      loadingVideoRef.current = { videoId: null, at: now };
      hostStallTrackerRef.current = { videoId: null, lastTime: -1, lastMovedAt: now, recoveryTriedAt: 0 };
      broadcastRoomState({
        ...currentRoom,
        playlist: (currentRoom.playlist || []).map((item) =>
          item.id === currentRoom.playback?.playlistItemId ? { ...item, status: 'played' } : item
        ),
        playback: {
          videoId: null,
          title: 'Fila vazia',
          artist: 'Adicione mais músicas para continuar a festa!',
          thumbnail: null,
          addedBy: null,
          playlistItemId: null,
          isPlaying: false,
          trackPosition: 0,
          updatedAt: now,
          skipVoters: [],
          skipTimerEndsAt: null
        }
      });
      setSkipCountdownSeconds(0);
      return;
    }

    const sortedQueue = [...currentRoom.queue].sort((a, b) => b.votes - a.votes);
    const nextTrack = sortedQueue[0];
    const remainingQueue = sortedQueue.slice(1);

    loadingVideoRef.current = { videoId: nextTrack.videoId, at: now };
    lastHostTimeRef.current = 0;
    lastHostCheckAtRef.current = now;
    hostStallTrackerRef.current = { videoId: nextTrack.videoId, lastTime: -1, lastMovedAt: now, recoveryTriedAt: 0 };

    if (playerRef.current && typeof playerRef.current.loadVideoById === 'function') {
      playerRef.current.loadVideoById({ videoId: nextTrack.videoId, startSeconds: 0 });
    }

    broadcastRoomState({
      ...currentRoom,
      playlist: (currentRoom.playlist || []).map((item) => {
        if (item.id === currentRoom.playback?.playlistItemId) return { ...item, status: 'played' };
        if (item.id === nextTrack.id) return { ...item, status: 'playing' };
        return item;
      }),
      playback: {
        videoId: nextTrack.videoId,
        title: nextTrack.title,
        artist: nextTrack.artist,
        thumbnail: nextTrack.thumbnail,
        addedBy: nextTrack.addedBy,
        addedById: nextTrack.addedById,
        playlistItemId: nextTrack.id,
        isPlaying: true,
        trackPosition: 0,
        updatedAt: now,
        skipVoters: [],
        skipTimerEndsAt: null
      },
      queue: remainingQueue
    });
    setLocalProgress(0);
    setSkipCountdownSeconds(0);
  };
  handleSkipNextRef.current = handleSkipNext;

  // Adicionar música: Se não houver música tocando ainda, inicia imediatamente no Player!
  const handleAddTrack = (rawTrack) => {
    const currentRoom = roomStateRef.current;
    if (!currentRoom || !rawTrack) return;

    const track = {
      ...rawTrack,
      title: cleanTrackTitle(rawTrack.title),
      artist: cleanArtistName(rawTrack.artist)
    };

    const alreadyQueuedOrPlaying = currentRoom.playback?.videoId === track.videoId || (currentRoom.playlist || []).some((item) =>
      item.videoId === track.videoId && ['queued', 'playing'].includes(item.status)
    );
    if (alreadyQueuedOrPlaying) return;

    if (isCoordinatorRef.current) {
      const nextScores = incrementPartyScore(currentRoom, userId, PARTY_SCORE_POINTS.ADD_TRACK, 'tracks');
      if (!currentRoom.playback.videoId) {
        const now = Date.now();
        const playlistItem = { ...createPlaylistItem(track, username, 'playing'), addedById: userId, voters: [] };
        lastAdvancedTrackRef.current = null;
        loadingVideoRef.current = { videoId: track.videoId, at: now };
        hostStallTrackerRef.current = { videoId: track.videoId, lastTime: -1, lastMovedAt: now, recoveryTriedAt: 0 };
        if (playerRef.current && typeof playerRef.current.loadVideoById === 'function') {
          playerRef.current.loadVideoById({ videoId: track.videoId, startSeconds: 0 });
        }

        broadcastRoomState({
          ...currentRoom,
          partyScores: nextScores,
          playlist: [...(currentRoom.playlist || []), playlistItem],
          playback: {
            videoId: track.videoId,
            title: track.title,
            artist: track.artist,
            thumbnail: track.thumbnail,
            addedBy: username,
            addedById: userId,
            playlistItemId: playlistItem.id,
            isPlaying: true,
            trackPosition: 0,
            updatedAt: now,
            skipVoters: [],
            skipTimerEndsAt: null
          }
        });
        setSkipCountdownSeconds(0);
        setActiveTab('lyrics');
        return;
      }

      const newQueueItem = { ...createPlaylistItem(track, username), addedById: userId, voters: [userId] };

      broadcastRoomState({
        ...currentRoom,
        partyScores: nextScores,
        queue: [...(currentRoom.queue || []), newQueueItem],
        playlist: [...(currentRoom.playlist || []), newQueueItem]
      });
      setActiveTab('queue');
    } else {
      // Convidado envia a ação em tempo real para o Host via WebSocket MQTT
      if (syncServiceRef.current) {
        syncServiceRef.current.sendAction({
          type: 'ADD_TO_QUEUE',
          track,
          senderId: userId,
          senderName: username
        });
      }
      setActiveTab('queue');
    }
  };

  // Adicionar por Link Direto do YouTube (vídeo único ou playlist de até 100 músicas)
  const handleAddCustomYoutubeUrl = async (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query || isImportingPlaylist) return;

    const playlistId = extractYouTubePlaylistId(query);
    if (playlistId) {
      setIsImportingPlaylist(true);
      setPlaylistImportStatus('Lendo músicas da playlist do YouTube...');
      try {
        const res = await fetch(`/api/playlist?list=${encodeURIComponent(playlistId)}`);
        const data = await res.json();
        if (!res.ok || !Array.isArray(data.tracks) || data.tracks.length === 0) {
          setPlaylistImportStatus(data.error || 'Não foi possível importar esta playlist.');
          return;
        }

        const tracksToImport = data.tracks.slice(0, MAX_IMPORT_PLAYLIST_TRACKS);
        let addedCount = 0;

        for (let i = 0; i < tracksToImport.length; i += 1) {
          const track = tracksToImport[i];
          const currentRoom = roomStateRef.current;
          const alreadyActive =
            currentRoom?.playback?.videoId === track.videoId ||
            (currentRoom?.queue || []).some((item) => item.videoId === track.videoId);
          if (!alreadyActive) {
            handleAddTrack(track);
            addedCount += 1;
            setPlaylistImportStatus(`Importando ${addedCount}/${tracksToImport.length} músicas da playlist...`);
            await new Promise((resolve) => setTimeout(resolve, 40));
          }
        }

        setSearchQuery('');
        setSearchResults([]);
        setPlaylistImportStatus(
          addedCount > 0
            ? `✅ ${addedCount} ${addedCount === 1 ? 'música importada' : 'músicas importadas'} da playlist${data.playlistTitle ? ` "${data.playlistTitle}"` : ''} (limite máx. ${MAX_IMPORT_PLAYLIST_TRACKS}).`
            : 'Todas as músicas desta playlist já estão na fila.'
        );
        setTimeout(() => setPlaylistImportStatus(''), 5000);
      } catch {
        setPlaylistImportStatus('Erro ao importar a playlist. Verifique se o link é público.');
      } finally {
        setIsImportingPlaylist(false);
      }
      return;
    }

    const extractedId = extractYouTubeId(query);
    if (!extractedId) return;

    // Se já foi encontrado nos resultados da busca
    const existing = searchResults.find((item) => item.videoId === extractedId);
    if (existing) {
      handleAddTrack(existing);
      setSearchQuery('');
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const videoDetails = await fetchYouTubeVideoDetails(extractedId);
      if (videoDetails) {
        handleAddTrack(videoDetails);
      }
    } finally {
      setIsSearching(false);
      setSearchQuery('');
      setSearchResults([]);
    }
  };

  // Votar numa música da fila
  const handleVoteTrack = (itemId) => {
    if (isCoordinatorRef.current) {
      const currentRoom = roomStateRef.current;
      if (!currentRoom) return;
      const target = (currentRoom.queue || []).find((item) => item.id === itemId);
      if (!target) return;
      const hasVoted = (target.voters || []).includes(userId);
      const updatedQueue = (currentRoom.queue || [])
        .map((item) => {
          if (item.id !== itemId) return item;
          const voters = item.voters || [];
          return hasVoted
            ? { ...item, votes: Math.max(0, (item.votes || 0) - 1), voters: voters.filter((id) => id !== userId) }
            : { ...item, votes: (item.votes || 0) + 1, voters: [...voters, userId] };
        })
        .sort((a, b) => (b.votes || 0) - (a.votes || 0));

      broadcastRoomState({
        ...currentRoom,
        queue: updatedQueue,
        partyScores: !hasVoted
          ? incrementPartyScore(currentRoom, userId, PARTY_SCORE_POINTS.VOTE_TRACK, 'votes')
          : currentRoom.partyScores
      });
    } else {
      if (syncServiceRef.current) {
        syncServiceRef.current.sendAction({
          type: 'VOTE_TRACK',
          itemId,
          senderId: userId
        });
      }
    }
  };

  const handleRemoveTrack = (itemId) => {
    if (isCoordinatorRef.current) {
      handleHostProcessGuestAction({ type: 'REMOVE_TRACK', itemId, senderId: userId });
    } else {
      syncServiceRef.current?.sendAction({ type: 'REMOVE_TRACK', itemId, senderId: userId });
    }
  };

  const handleClearQueue = () => {
    if (!isHostRef.current) return;
    const totalCount = (roomStateRef.current?.playlist || roomStateRef.current?.queue || []).length;
    if (totalCount === 0) return;
    if (!window.confirm(`Tem certeza de que deseja limpar toda a playlist (${totalCount} ${totalCount === 1 ? 'música' : 'músicas'})? A música atual continuará tocando.`)) return;
    handleHostProcessGuestAction({ type: 'CLEAR_QUEUE', senderId: userId });
  };

  const handleCreateThemePoll = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const validOptions = pollOptionsInput.map((o) => o.trim()).filter(Boolean);
    if (validOptions.length < 2) return;
    const action = {
      type: 'CREATE_THEME_POLL',
      senderId: userId,
      senderName: username,
      options: validOptions
    };
    if (isCoordinatorRef.current) {
      handleHostProcessGuestAction(action);
    } else {
      syncServiceRef.current?.sendAction(action);
    }
    setShowPollCreator(false);
  };

  const handleVoteThemePoll = (optionId) => {
    const action = { type: 'VOTE_THEME_POLL', senderId: userId, optionId };
    if (isCoordinatorRef.current) {
      handleHostProcessGuestAction(action);
    } else {
      syncServiceRef.current?.sendAction(action);
    }
  };

  const handleApplyThemePoll = (optionId) => {
    if (!isHostRef.current) return;
    handleHostProcessGuestAction({ type: 'APPLY_THEME_POLL', senderId: userId, optionId });
  };

  const handleCloseThemePoll = () => {
    const action = { type: 'CLOSE_THEME_POLL', senderId: userId };
    if (isCoordinatorRef.current) {
      handleHostProcessGuestAction(action);
    } else {
      syncServiceRef.current?.sendAction(action);
    }
  };

  const handleClearChat = () => {
    if (!isHostRef.current) return;
    if (!(roomStateRef.current?.chat || []).length) return;
    if (!window.confirm('Tem certeza de que deseja limpar todas as mensagens do chat para todos os participantes?')) return;
    handleHostProcessGuestAction({ type: 'CLEAR_CHAT', senderId: userId });
  };

  const handleAvatarFileChange = async (event, onAvatarProcessed = handleAvatarChange) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const isGif = isGifFile(file);
    if (!file.type.startsWith('image/') && !isGif) {
      setErrorMsg('Escolha um arquivo de imagem ou GIF válido.');
      return;
    }
    try {
      if (isGif) {
        const gifDataUrl = await readGifAvatarDataUrl(file);
        onAvatarProcessed(gifDataUrl);
      } else {
        if (file.size > MAX_AVATAR_FILE_BYTES) {
          setErrorMsg('A imagem original deve ter até 5 MB.');
          return;
        }
        onAvatarProcessed(await compressAvatarImage(file));
      }
      setErrorMsg('');
    } catch (error) {
      setErrorMsg(error.message || 'Não foi possível usar essa imagem.');
    }
  };

  const handleRoomIconFileChange = async (event, callback) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Escolha um arquivo de imagem válido.');
      return;
    }
    if (file.size > MAX_AVATAR_FILE_BYTES) {
      setErrorMsg('A imagem original deve ter até 5 MB.');
      return;
    }
    try {
      const compressed = await compressAvatarImage(file);
      callback(compressed);
      setErrorMsg('');
    } catch (error) {
      setErrorMsg(error.message || 'Não foi possível usar essa imagem para a party.');
    }
  };

  const handleSendChat = (text = chatInput) => {
    const messageText = text.trim().slice(0, MAX_CHAT_CHARACTERS);
    if (!messageText) return;
    const currentRoom = roomStateRef.current;
    if (!currentRoom) return;
    const mentions = extractMentionsFromText(messageText, currentRoom.members || []);
    const message = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      senderId: userId,
      senderName: username.trim(),
      text: messageText,
      mentions
    };
    if (isCoordinatorRef.current) handleHostProcessGuestAction({ type: 'CHAT_MESSAGE', message });
    else syncServiceRef.current?.sendAction({ type: 'CHAT_MESSAGE', message });
    setChatInput('');
    setMentionQuery(null);
    setChatError('');
    isChatAtBottomRef.current = true;
    setIsChatAtBottom(true);
    setHasNewMessagesBelow(false);
    requestAnimationFrame(() => {
      scrollChatToBottom('smooth');
    });
  };

  const handleAppendEmojiToChat = (emoji) => {
    setChatInput((prev) => {
      const next = `${prev}${emoji}`;
      return next.length <= MAX_CHAT_CHARACTERS ? next : prev;
    });
    requestAnimationFrame(() => {
      chatInputRef.current?.focus();
    });
  };

  const handleChatInputChange = (value) => {
    setChatInput(value);
    const match = value.match(/(?:^|\s)@([^\s@]{0,24})$/);
    if (match) {
      setMentionQuery(match[1]);
      setMentionHighlightIndex(0);
    } else {
      setMentionQuery(null);
    }
  };

  const handleSelectMentionCandidate = (memberName) => {
    const cleanName = String(memberName || '').trim();
    if (!cleanName) return;
    setChatInput((prev) => {
      const replaced = prev.replace(/(^|\s)@[^\s@]{0,24}$/, `$1@${cleanName} `);
      return replaced.slice(0, MAX_CHAT_CHARACTERS);
    });
    setMentionQuery(null);
    setMentionHighlightIndex(0);
    requestAnimationFrame(() => {
      chatInputRef.current?.focus();
    });
  };

  const handleMentionUserInChat = useCallback((memberName) => {
    const cleanName = String(memberName || '').trim();
    if (!cleanName) return;
    setActiveTab('chat');
    setChatInput((prev) => {
      const mentionToken = `@${cleanName} `;
      if (prev.toLowerCase().includes(`@${cleanName.toLowerCase()}`)) return prev;
      const prefix = prev && !/\s$/.test(prev) ? `${prev} ` : prev;
      const next = `${prefix}${mentionToken}`;
      return next.length <= MAX_CHAT_CHARACTERS ? next : prev;
    });
    setMentionQuery(null);
    requestAnimationFrame(() => {
      chatInputRef.current?.focus();
    });
  }, []);

  const handleEditChatMessage = useCallback((messageId, newText) => {
    const cleanText = String(newText || '').trim().slice(0, MAX_CHAT_CHARACTERS);
    if (!messageId || !cleanText) return;
    const action = {
      type: 'EDIT_CHAT_MESSAGE',
      messageId,
      senderId: userId,
      text: cleanText
    };
    if (isCoordinatorRef.current) handleHostProcessGuestAction(action);
    else syncServiceRef.current?.sendAction(action);
  }, [userId]);

  const handleDeleteChatMessage = useCallback((messageId) => {
    if (!messageId) return;
    const action = {
      type: 'DELETE_CHAT_MESSAGE',
      messageId,
      senderId: userId
    };
    if (isCoordinatorRef.current) handleHostProcessGuestAction(action);
    else syncServiceRef.current?.sendAction(action);
  }, [userId]);

  const handleReactChatMessage = useCallback((messageId, emoji) => {
    if (!messageId || !emoji) return;
    const action = {
      type: 'REACT_CHAT_MESSAGE',
      messageId,
      emoji,
      userId,
      userName: username.trim() || 'Convidado'
    };
    if (isCoordinatorRef.current) handleHostProcessGuestAction(action);
    else syncServiceRef.current?.sendAction(action);
  }, [userId, username]);

  const handleTriggerPartyEffect = (effectType) => {
    const now = Date.now();
    if (now - lastEffectTriggeredAtRef.current < 2500) return;
    lastEffectTriggeredAtRef.current = now;
    setEffectCooldown(true);
    window.setTimeout(() => setEffectCooldown(false), 2500);

    const action = {
      type: 'TRIGGER_PARTY_EFFECT',
      effectType,
      effectId: `fx_${now}_${Math.random().toString(36).slice(2, 7)}`,
      senderId: userId,
      senderName: username.trim() || 'Convidado'
    };
    if (isCoordinatorRef.current) {
      handleHostProcessGuestAction(action);
    } else {
      syncServiceRef.current?.sendAction(action);
    }
  };

  const handleSendGif = async (selectedGif = null) => {
    if (isSendingGif) return;
    setIsSendingGif(true);
    setChatError('');
    try {
      let gif = selectedGif;
      if (!gif) {
        const pastedLink = normalizeTenorGifUrl(gifInput);
        if (!pastedLink) throw new Error('Cole um link válido do Tenor ou um link direto de GIF.');
        if (pastedLink.kind === 'image') gif = { gifUrl: pastedLink.url };
        else {
          const response = await fetch(`/api/tenor-gifs?url=${encodeURIComponent(pastedLink.url)}`);
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || 'Não foi possível resolver o link do Tenor.');
          gif = data;
        }
      }

      const playableGif = normalizeTenorGifUrl(gif?.gifUrl || '');
      if (playableGif?.kind !== 'image') throw new Error('O link do Tenor não retornou um GIF compatível.');
      const message = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        senderId: userId,
        senderName: username.trim(),
        type: 'gif',
        gifKind: 'image',
        gifUrl: playableGif.url
      };
      if (isCoordinatorRef.current) handleHostProcessGuestAction({ type: 'CHAT_MESSAGE', message });
      else syncServiceRef.current?.sendAction({ type: 'CHAT_MESSAGE', message });
      setGifInput('');
      setGifSearchQuery('');
      setGifResults([]);
      setShowGifInput(false);
      isChatAtBottomRef.current = true;
      setIsChatAtBottom(true);
      setHasNewMessagesBelow(false);
      requestAnimationFrame(() => {
        scrollChatToBottom('smooth');
      });
    } catch (error) {
      setChatError(error.message || 'Não foi possível inserir este GIF.');
    } finally {
      setIsSendingGif(false);
    }
  };

  // Sair da sala mantendo a sala aberta para retorno a qualquer momento
  const leaveRoom = () => {
    const currentRoom = roomStateRef.current;
    if (currentRoom) {
      const cleanId = normalizeRoomCode(currentRoom.roomId);
      const lastInfo = {
        roomId: currentRoom.roomId,
        roomName: currentRoom.roomName,
        roomIcon: currentRoom.roomIcon || null,
        pinCode: currentRoom.pinCode,
        username: username.trim(),
        isHost: isHostRef.current
      };
      try {
        localStorage.setItem('party_last_room', JSON.stringify(lastInfo));
        // Registra que o usuário saiu da sala para consultar estado remoto primeiro ao retornar
        localStorage.setItem(`party_exited_${cleanId}`, String(Date.now()));
      } catch {}
      setLastRoomInfo(lastInfo);
    }

    if (isCoordinatorRef.current && currentRoom) {
      // O admin (ou coordenador temporário) sai da sala, mas a sala permanece ativa para os membros ou para reentrar
      broadcastRoomState(buildCoordinatorLeaveRoomState(currentRoom, userId, isHostRef.current));
    } else {
      syncServiceRef.current?.sendAction({ type: 'USER_LEFT', userId });
    }

    syncServiceRef.current?.destroy({ delayDisconnectMs: 400 });
    syncServiceRef.current = null;
    setInRoom(false);
    setRoomState(null);
    setLyricsData({ loading: false, synced: [], plain: '', error: null });
    setTranslationData({ loading: false, synced: [], plain: '', error: null, targetLang: 'pt' });
    setChatInput('');
    setUnreadChatCount(0);
    setUnreadMentionCount(0);
    setMentionQuery(null);
    setActivePartyEffects([]);
    setActivityToasts([]);
    prevMembersRef.current = null;
    lastShownActivityIdRef.current = null;
    setSyncStatusMsg('');
    lastHandledSyncNonceRef.current = 0;
    lastPlayedEffectIdRef.current = null;
    joinedRoomConfirmedRef.current = false;
    setRoomBrokerIndex(null);
    if (playerRef.current) {
      playerRef.current.destroy();
      playerRef.current = null;
    }
  };

  // Exclusão definitiva da sala pelo anfitrião
  const deleteRoom = () => {
    if (!window.confirm('Tem certeza de que deseja excluir permanentemente esta sala? Todos os membros serão desconectados.')) return;
    const currentRoom = roomStateRef.current;
    if (currentRoom) {
      const closedState = {
        ...currentRoom,
        chat: [],
        queue: [],
        playlist: [],
        members: [],
        partyScores: {},
        partyScoresResetAt: Date.now(),
        closedAt: Date.now(),
        playback: { ...INITIAL_PLAYBACK_STATE, updatedAt: Date.now() }
      };
      broadcastRoomState(closedState);
      try {
        localStorage.removeItem(`party_room_${currentRoom.roomId}`);
        localStorage.removeItem(`party_admin_room_${currentRoom.roomId}`);
        const storedLast = localStorage.getItem('party_last_room');
        if (storedLast && JSON.parse(storedLast)?.roomId === currentRoom.roomId) {
          localStorage.removeItem('party_last_room');
          setLastRoomInfo(null);
        }
      } catch {}
      syncServiceRef.current?.clearRetainedState?.();
    }
    syncServiceRef.current?.sendAction({ type: 'USER_LEFT', userId });
    syncServiceRef.current?.destroy({ delayDisconnectMs: 400 });
    syncServiceRef.current = null;
    setInRoom(false);
    setRoomState(null);
    joinedRoomConfirmedRef.current = false;
    setRoomBrokerIndex(null);
    if (playerRef.current) {
      playerRef.current.destroy();
      playerRef.current = null;
    }
  };

  // Clicar num verso da letra (se for o Anfitrião, avança a música para aquele verso igual ao BetterLyrics)
  const handleSeekToLyric = (timeInSeconds) => {
    const currentRoom = roomStateRef.current;
    if (!isHostRef.current || !playerRef.current || typeof playerRef.current.seekTo !== 'function' || !currentRoom) return;
    const now = Date.now();
    playerRef.current.seekTo(timeInSeconds, true);
    setLocalProgress(timeInSeconds);
    lastHostTimeRef.current = timeInSeconds;
    lastHostCheckAtRef.current = now;

    broadcastRoomState({
      ...currentRoom,
      playback: {
        ...currentRoom.playback,
        trackPosition: timeInSeconds,
        updatedAt: now,
        lastSeekAt: now
      }
    });
  };
  seekLyricRef.current = handleSeekToLyric;

  // Avançar ou retroceder a música utilizando a barra de progresso (Anfitrião)
  const handleProgressBarSeek = (e) => {
    if (!isHostRef.current || !playerRef.current || !duration || !roomStateRef.current?.playback?.videoId) return;
    const now = Date.now();
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const targetSeconds = (clickX / rect.width) * duration;

    if (typeof playerRef.current.seekTo === 'function') {
      playerRef.current.seekTo(targetSeconds, true);
    }
    setLocalProgress(targetSeconds);
    lastHostTimeRef.current = targetSeconds;
    lastHostCheckAtRef.current = now;

    const currentRoom = roomStateRef.current;
    broadcastRoomState({
      ...currentRoom,
      playback: {
        ...currentRoom.playback,
        trackPosition: targetSeconds,
        updatedAt: now,
        lastSeekAt: now
      }
    });
  };

  // Votação democrática para pular a música
  const handleVoteSkipTrack = () => {
    if (!roomStateRef.current?.playback?.videoId) return;
    if (isCoordinatorRef.current) {
      handleHostProcessGuestAction({ type: 'VOTE_SKIP_TRACK', senderId: userId });
    } else {
      syncServiceRef.current?.sendAction({ type: 'VOTE_SKIP_TRACK', senderId: userId });
    }
  };

  // Alteração de apelido, foto/GIF de perfil e/ou dados da party (nome e ícone) em tempo real
  const handleOpenEditName = () => {
    setEditingNameInput(username);
    setEditingAvatarInput(userAvatar);
    setEditingAvatarError('');
    setEditingRoomNameInput(roomState?.roomName || '');
    setEditingRoomDescriptionInput(roomState?.roomDescription || '');
    setEditingRoomIconInput(roomState?.roomIcon || '');
    setEditingModalFocus('name');
    setIsEditingModalOpen(true);
  };

  const handleOpenEditRoomName = () => {
    setEditingNameInput(username);
    setEditingAvatarInput(userAvatar);
    setEditingAvatarError('');
    setEditingRoomNameInput(roomState?.roomName || '');
    setEditingRoomDescriptionInput(roomState?.roomDescription || '');
    setEditingRoomIconInput(roomState?.roomIcon || '');
    setEditingModalFocus('room');
    setIsEditingModalOpen(true);
  };

  const handleEditModalAvatarFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const isGif = isGifFile(file);
    if (!file.type.startsWith('image/') && !isGif) {
      setEditingAvatarError('Escolha um arquivo de imagem ou GIF válido.');
      return;
    }
    try {
      if (isGif) {
        const gifDataUrl = await readGifAvatarDataUrl(file);
        setEditingAvatarInput(gifDataUrl);
      } else {
        if (file.size > MAX_AVATAR_FILE_BYTES) {
          setEditingAvatarError('A imagem original deve ter até 5 MB.');
          return;
        }
        setEditingAvatarInput(await compressAvatarImage(file));
      }
      setEditingAvatarError('');
    } catch (error) {
      setEditingAvatarError(error.message || 'Não foi possível usar essa imagem.');
    }
  };

  const handleConfirmEditModal = (e) => {
    if (e && e.preventDefault) e.preventDefault();

    const cleanRoomName = editingRoomNameInput.trim().slice(0, 50);
    const cleanRoomDescription = editingRoomDescriptionInput.trim().slice(0, 140);
    const cleanUserName = editingNameInput.trim().slice(0, 32);
    const cleanUserAvatar = editingAvatarInput || userAvatar;
    const cleanRoomIcon = editingRoomIconInput || null;

    const oldRoomName = roomState?.roomName || '';
    const oldRoomDescription = roomState?.roomDescription || '';
    const oldRoomIcon = roomState?.roomIcon || null;
    const oldUserName = username;
    const oldUserAvatar = userAvatar;

    const roomNameChanged = cleanRoomName && cleanRoomName !== oldRoomName;
    const roomDescriptionChanged = cleanRoomDescription !== oldRoomDescription;
    const roomIconChanged = cleanRoomIcon !== oldRoomIcon;
    const roomChanged = roomNameChanged || roomDescriptionChanged || roomIconChanged;
    const userChanged = cleanUserName && cleanUserName !== oldUserName;
    const avatarChanged = cleanUserAvatar && cleanUserAvatar !== oldUserAvatar;

    if (!roomChanged && !userChanged && !avatarChanged) {
      setIsEditingModalOpen(false);
      return;
    }

    if (avatarChanged) {
      handleAvatarChange(cleanUserAvatar);
      const avatarAction = {
        type: 'UPDATE_AVATAR',
        userId,
        avatar: cleanUserAvatar
      };
      if (isCoordinatorRef.current) {
        handleHostProcessGuestAction(avatarAction);
      } else {
        syncServiceRef.current?.sendAction(avatarAction);
      }
    }

    if (userChanged) {
      handleUsernameChange(cleanUserName);
      rememberUserName(cleanUserName);

      const action = {
        type: 'RENAME_USER',
        userId,
        newName: cleanUserName,
        oldName: oldUserName
      };
      const chatAction = {
        type: 'CHAT_MESSAGE',
        message: {
          id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderId: 'system',
          senderName: 'Party Together',
          type: 'text',
          text: `🔄 ${oldUserName} alterou seu nome para ${cleanUserName}.`
        }
      };

      if (isCoordinatorRef.current) {
        handleHostProcessGuestAction(action);
        handleHostProcessGuestAction(chatAction);
      } else {
        syncServiceRef.current?.sendAction(action);
        syncServiceRef.current?.sendAction(chatAction);
      }
    }

    if (roomChanged) {
      const finalRoomName = cleanRoomName || oldRoomName;
      if (isCoordinatorRef.current) {
        const nextRoom = {
          ...roomStateRef.current,
          roomName: finalRoomName,
          roomDescription: cleanRoomDescription,
          roomIcon: cleanRoomIcon
        };
        broadcastRoomState(nextRoom);
        handleHostProcessGuestAction({
          type: 'CHAT_MESSAGE',
          message: {
            id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            senderId: 'system',
            senderName: 'Party Together',
            type: 'text',
            text: `🏷️ Os dados da party foram atualizados para "${finalRoomName}".`
          }
        });
      } else {
        syncServiceRef.current?.sendAction({
          type: 'RENAME_ROOM',
          senderId: userId,
          newName: finalRoomName,
          newDescription: cleanRoomDescription,
          newIcon: cleanRoomIcon,
          oldName: oldRoomName
        });
        syncServiceRef.current?.sendAction({
          type: 'CHAT_MESSAGE',
          message: {
            id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            senderId: 'system',
            senderName: 'Party Together',
            type: 'text',
            text: `🏷️ ${cleanUserName || username} atualizou os dados da party.`
          }
        });
      }
    }

    try {
      const raw = localStorage.getItem('party_last_room');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.roomId === roomState?.roomId) {
          const updatedLast = {
            ...parsed,
            ...(roomChanged ? { roomName: cleanRoomName || oldRoomName, roomIcon: cleanRoomIcon } : {}),
            ...(userChanged ? { username: cleanUserName } : {})
          };
          localStorage.setItem('party_last_room', JSON.stringify(updatedLast));
          setLastRoomInfo((prev) => (prev ? { ...prev, ...updatedLast } : null));
        }
      }
    } catch {}

    setIsEditingModalOpen(false);
  };

  const handleVolumeChange = (e) => {
    const val = Number(e.target.value);
    setVolume(val);
    setIsMuted(val === 0);
    if (playerRef.current && playerRef.current.setVolume) {
      playerRef.current.setVolume(val);
    }
  };

  const formatTime = (sec) => {
    if (!sec || isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const playlistToDisplay = roomState ? [
    ...(roomState.playlist || []).filter((item) => item.status === 'playing'),
    ...(roomState.queue || []).map((item) => ({ ...item, status: 'queued' })),
    ...(roomState.playlist || []).filter((item) => item.status === 'played')
  ] : [];
  const partyKing = roomState ? getPartyKing(roomState) : null;
  const myPartyScore = getActivePartyScore(roomState, userId);
  const mentionCandidates = mentionQuery !== null && roomState
    ? (roomState.members || []).filter((m) =>
        m.id !== userId && String(m.name || '').toLowerCase().includes(mentionQuery.toLowerCase())
      )
    : [];
  const isTrackActive = (videoId) => roomState?.playback?.videoId === videoId || (roomState?.playlist || []).some((item) =>
    item.videoId === videoId && ['queued', 'playing'].includes(item.status)
  );
  const isDirectInvite = Boolean(new URLSearchParams(window.location.search).get('room') && new URLSearchParams(window.location.search).get('pin'));

  // ============================================================================
  // TELA 1: LOGIN / LOBBY COM FUNDO MOSAICO DE ÁLBUNS ESTILO NETFLIX & SPOTIFY
  // ============================================================================
  if (!inRoom) {
    return (
      <div className="relative min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center p-4 overflow-hidden">
        {/* Mosaico Diagonal de Capas de Álbuns Famosos ao Fundo */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none">
          <div className="absolute -inset-[15%] grid h-[130%] w-[130%] grid-cols-4 auto-rows-fr sm:grid-cols-6 md:grid-cols-8 gap-3 p-4 opacity-55 scale-110 -rotate-6 transform origin-center">
            {ALBUM_MOSAIC_COVERS.map((coverUrl, index) => (
              <div
                key={index}
                className="aspect-square rounded-xl overflow-hidden shadow-lg bg-zinc-900 border border-white/5"
              >
                <img
                  src={coverUrl}
                  alt=""
                  className="h-full w-full object-cover saturate-125 contrast-105"
                  loading={index < 8 ? 'eager' : 'lazy'}
                  decoding="async"
                  referrerPolicy="no-referrer"
                />
              </div>
            ))}
          </div>
          {/* Vinheta Gradiente Estilo Netflix / Spotify sobre as capas */}
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/75 via-zinc-950/55 to-zinc-950/65" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_10%,#09090b_85%)]" />
        </div>

        {/* Card Central de Entrada */}
        <div className="relative z-10 w-full max-w-md bg-zinc-900/85 backdrop-blur-xl border border-white/10 rounded-3xl p-7 shadow-2xl shadow-black/80">
          <div className="flex items-center gap-3.5 mb-6">
            <div className="flex items-center gap-3.5 min-w-0">
            <PartyTogetherLogo className="w-13 h-13" iconSize="w-7 h-7" />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent">
                Party Together
              </h1>
              <p className="text-xs text-zinc-400">
                Ouça YouTube Music sincronizado com letras ao vivo
              </p>
            </div>
            </div>
          </div>

          {/* Preview do Perfil Fofo Aleatório do Usuário */}
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-zinc-950/80 border border-zinc-800/90 mb-5">
            <div className="relative shrink-0">
              <img
                src={userAvatar}
                alt="Seu Avatar"
                className="w-12 h-12 rounded-full border-2 border-red-500/60 shadow-md object-cover bg-zinc-800"
              />
              {isGifAvatar(userAvatar) && (
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1 py-0.2 rounded bg-red-600 text-[8px] font-extrabold uppercase tracking-wider text-white shadow">
                  GIF
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[11px] uppercase tracking-wider text-red-400 font-bold block">
                Seu perfil na Festa
              </span>
              <input
                type="text"
                placeholder="Digite seu Nickname..."
                value={username}
                onChange={(e) => handleUsernameChange(e.target.value)}
                className="w-full mt-0.5 bg-transparent text-sm font-semibold text-white placeholder-zinc-500 focus:outline-none border-b border-zinc-800 focus:border-red-500 pb-0.5"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                handleAvatarChange(getRandomCuteAvatar('party_' + Math.random().toString(36).substring(2, 10)));
                setErrorMsg('');
              }}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
              title="Escolher outro avatar antes de entrar"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
              title="Anexar foto ou GIF animado do computador"
            >
              <ImagePlus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleOpenAvatarTenorModal('lobby')}
              className="px-2.5 py-2 rounded-xl bg-red-600/20 hover:bg-red-600/35 border border-red-500/40 text-red-300 text-[11px] font-extrabold transition cursor-pointer"
              title="Escolher GIF de perfil pelo Tenor"
            >
              GIF
            </button>
            <input ref={avatarInputRef} type="file" accept="image/gif,image/*" onChange={handleAvatarFileChange} className="hidden" />
          </div>
          <p className="-mt-3 mb-3 px-1 text-[11px] text-zinc-400">
            Você também pode alterar seu nome e avatar a qualquer momento dentro da sala.
          </p>

          {/* Sugestões de Nomes Utilizados Anteriormente */}
          {previousNames.length > 0 && (
            <div className="mb-4 px-1">
              <span className="text-[11px] text-zinc-400 font-medium block mb-1.5 flex items-center gap-1">
                <RotateCcw className="w-3 h-3 text-red-400" /> Nomes recentes (máx. 3):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {previousNames.slice(0, 3).map((prevName) => (
                  <button
                    key={prevName}
                    type="button"
                    onClick={() => handleUsernameChange(prevName)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                      username === prevName
                        ? 'bg-red-600/30 text-red-300 border border-red-500/50'
                        : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700/60'
                    }`}
                    title={`Usar nome "${prevName}"`}
                  >
                    {prevName}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Notificação em Tempo Real da Party Anterior Ativa (Online & Alguém Ouvindo Música) */}
          {previousPartyStatus?.isActive ? (
            <div className="mb-5 p-4 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-zinc-950/90 to-red-950/80 border-2 border-emerald-500/70 shadow-2xl shadow-emerald-950/50 relative overflow-hidden">
              <div className="absolute top-0 right-0 transform translate-x-4 -translate-y-4 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-center justify-between gap-2 relative z-10 mb-2.5">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                  </span>
                  <span className="text-[11px] uppercase font-black text-emerald-400 tracking-wider flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 animate-spin text-emerald-400" style={{ animationDuration: '3s' }} />
                    Sua Party Anterior está Online & Tocando!
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleToggleDesktopNotifications}
                  className="text-[10px] text-zinc-300 hover:text-white transition flex items-center gap-1 bg-zinc-900/90 px-2 py-1 rounded-lg border border-zinc-700/80 cursor-pointer"
                  title="Ativar/desativar notificações do navegador"
                >
                  {partyNotificationsEnabled ? <BellRing className="w-3 h-3 text-emerald-400" /> : <BellOff className="w-3 h-3 text-zinc-500" />}
                  {partyNotificationsEnabled ? 'Notificações Ativas' : 'Ativar Notificações'}
                </button>
              </div>

              <div className="flex items-center gap-3 bg-black/50 p-2.5 rounded-xl border border-white/10 mb-3 relative z-10">
                {previousPartyStatus.playback?.thumbnail ? (
                  <img
                    src={previousPartyStatus.playback.thumbnail}
                    alt={previousPartyStatus.playback.title}
                    className="w-12 h-12 rounded-lg object-cover border border-zinc-700/80 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0">
                    <Disc3 className="w-6 h-6 text-emerald-400 animate-spin" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate">
                    {previousPartyStatus.playback?.title || 'Música ao vivo'}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">
                    {previousPartyStatus.playback?.artist || previousPartyStatus.roomName}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                      <Users className="w-3 h-3" /> {previousPartyStatus.memberCount} pessoa{previousPartyStatus.memberCount === 1 ? '' : 's'} ouvindo
                    </span>
                    <span className="text-zinc-600 text-[10px]">•</span>
                    <span className="text-[10px] text-zinc-400 truncate">
                      {previousPartyStatus.roomName} ({previousPartyStatus.roomId})
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleJoinPreviousPartyDirect(previousPartyStatus)}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 transition transform active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-white" />
                Retornar e Entrar na Party Agora
              </button>
            </div>
          ) : lastRoomInfo && lastRoomInfo.roomId ? (
            <div className="mb-4 p-3 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-between gap-3 shadow-inner">
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider block">
                  Voltar à última sala
                </span>
                <p className="text-xs font-semibold text-zinc-200 truncate">
                  {lastRoomInfo.roomName || 'Party'} ({lastRoomInfo.roomId})
                </p>
                <span className="text-[11px] text-zinc-400">
                  Nome: <strong className="text-zinc-300">{lastRoomInfo.username || username}</strong> {lastRoomInfo.isHost ? '(Anfitrião)' : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode('join');
                  setRoomCodeInput(lastRoomInfo.roomId);
                  if (lastRoomInfo.pinCode) setPinInput(lastRoomInfo.pinCode);
                  if (lastRoomInfo.username) handleUsernameChange(lastRoomInfo.username);
                }}
                className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 transition shrink-0 cursor-pointer flex items-center gap-1"
                title="Preencher código e PIN da última sala"
              >
                <RotateCcw className="w-3.5 h-3.5 text-red-400" />
                Usar dados
              </button>
            </div>
          ) : null}

          {/* Alternador Criar vs Entrar */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-950/90 rounded-xl mb-5 border border-zinc-800">
            <button
              type="button"
              onClick={() => {
                setMode('create');
                setErrorMsg('');
              }}
              className={`py-2.5 text-xs font-bold rounded-lg transition cursor-pointer ${mode === 'create'
                ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow'
                : 'text-zinc-400 hover:text-white'
                }`}
            >
              Criar Sessão (Host)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('join');
                setErrorMsg('');
              }}
              className={`py-2.5 text-xs font-bold rounded-lg transition cursor-pointer ${mode === 'join'
                ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow'
                : 'text-zinc-400 hover:text-white'
                }`}
            >
              Entrar com Código
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-red-950/70 border border-red-800 text-red-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={mode === 'create' ? handleCreateRoom : handleJoinRoom} className="space-y-4">
            {mode === 'create' ? (
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Ícone e Nome da Festa / Sala
                </label>
                <div className="flex items-center gap-2.5">
                  <div className="relative shrink-0">
                    {roomIconInput ? (
                      <img
                        src={roomIconInput}
                        alt="Ícone da Party"
                        className="w-11 h-11 rounded-2xl bg-zinc-800 object-cover border border-red-500/40 shadow-md"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center">
                        <PartyTogetherLogo className="w-8 h-8" iconSize="w-4 h-4" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <input
                      type="text"
                      value={roomNameInput}
                      onChange={(e) => setRoomNameInput(e.target.value)}
                      placeholder="Ex: Sexta Indie & Pop"
                      maxLength={50}
                      className="w-full px-3.5 py-2.5 bg-zinc-950/90 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setRoomIconInput(getRandomCuteAvatar('party_room_' + Math.random().toString(36).substring(2, 10)))}
                    className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition cursor-pointer shrink-0"
                    title="Gerar outro ícone fofo para a party"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => roomIconFileInputRef.current?.click()}
                    className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition cursor-pointer shrink-0"
                    title="Carregar imagem local do computador para o ícone"
                  >
                    <ImagePlus className="w-4 h-4" />
                  </button>
                  <input
                    ref={roomIconFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleRoomIconFileChange(e, setRoomIconInput)}
                    className="hidden"
                  />
                </div>

                {/* Sugestões de temas para a festa */}
                <div className="mt-2.5">
                  <span className="text-[11px] text-zinc-400 font-medium block mb-1.5">
                    Sugestões de tema (opcional):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PARTY_THEME_SUGGESTIONS.map((themeItem) => (
                      <button
                        key={themeItem.name}
                        type="button"
                        onClick={() => {
                          setRoomNameInput(themeItem.name);
                          setRoomDescriptionInput(themeItem.description);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer border ${
                          roomNameInput === themeItem.name
                            ? 'bg-red-600/25 text-red-300 border-red-500/60'
                            : 'bg-zinc-950/70 hover:bg-zinc-800 text-zinc-300 border-zinc-800'
                        }`}
                      >
                        {themeItem.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Descrição opcional do tema da festa */}
                <div className="mt-3">
                  <label className="block text-xs font-medium text-zinc-400 mb-1 flex items-center justify-between">
                    <span>Descrição da Festa (opcional)</span>
                    <span className="text-[10px] text-zinc-500 font-mono">{roomDescriptionInput.length}/140</span>
                  </label>
                  <input
                    type="text"
                    value={roomDescriptionInput}
                    onChange={(e) => setRoomDescriptionInput(e.target.value)}
                    placeholder="Ex: Tema livre, mas hoje estamos na vibe dos anos 80!"
                    maxLength={140}
                    className="w-full px-3.5 py-2 bg-zinc-950/90 border border-zinc-800 rounded-xl text-xs focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>
            ) : isDirectInvite ? (
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 px-3.5 py-3 text-xs text-zinc-300">
                Entrando na sala <strong className="text-white">{roomCodeInput}</strong> com o PIN do convite.
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Código da Sala (Ex: PT-A1B2)
                </label>
                <input
                  type="text"
                  placeholder="PT-XXXX"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 bg-zinc-950/90 border border-zinc-800 rounded-xl text-sm uppercase focus:outline-none focus:border-red-500"
                />
              </div>
            )}

            {mode === 'create' || !isDirectInvite ? <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                PIN de Acesso da Sala
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="1234"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-zinc-950/90 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-red-500"
                />
              </div>
            </div> : null}

            <button
              type="submit"
              disabled={isJoiningRoom}
              className="w-full py-3.5 bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 hover:brightness-110 disabled:opacity-60 text-white font-bold rounded-xl shadow-lg shadow-red-600/30 transition cursor-pointer flex items-center justify-center gap-2"
            >
              {isJoiningRoom ? (
                <>
                  <Disc3 className="w-5 h-5 animate-spin" /> Conectando à Sala...
                </>
              ) : mode === 'create' ? (
                'Criar Party & Escolher Músicas'
              ) : (
                'Entrar na Party'
              )}
            </button>
          </form>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={openNewsPanel}
              className="relative flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition cursor-pointer bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-amber-500 dark:text-amber-300 border border-zinc-200 dark:border-transparent shadow-sm"
            >
              <Bell className="h-4 w-4" /> Novidades
              {hasUnseenNews && (
                <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={handleInstallApp}
              className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition cursor-pointer bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-transparent shadow-sm"
            >
              <Download className="w-4 h-4" /> {installPrompt ? 'Instalar' : 'Instalar / sidebar'}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Alternar para Modo Claro (White mode)' : 'Alternar para Modo Escuro (Dark mode)'}
              className="flex shrink-0 items-center justify-center px-3 py-2.5 rounded-xl transition cursor-pointer bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-amber-500 dark:text-amber-300 border border-zinc-200 dark:border-transparent shadow-sm"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
          {showNews && <NewsPanel onClose={closeNewsPanel} hasUnseenNews={hasUnseenNews} isAutoNotification={isAutoNewsOpen} />}
          {showInstallHelp && <InstallHelpPanel onClose={() => setShowInstallHelp(false)} />}
          {showAvatarTenorModal && (
            <TenorGifModal
              query={gifSearchQuery}
              onQueryChange={setGifSearchQuery}
              results={gifResults}
              isSearching={isSearchingGifs}
              error={avatarTenorError}
              manualLink={gifInput}
              onManualLinkChange={setGifInput}
              isSending={false}
              onChoose={handleSelectAvatarTenorGif}
              onSendLink={() => handleSelectAvatarTenorGif()}
              onClose={closeAvatarTenorModal}
            />
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // TELA 2: SALA ATIVA (PLAYER SINCRONIZADO + BETTERLYRICS + BUSCA YT MUSIC)
  // ============================================================================
  return (
    <div className="min-h-screen lg:h-screen lg:max-h-screen bg-zinc-950 text-white flex flex-col relative overflow-x-hidden lg:overflow-hidden">
      {/* Animações de Festa Sincronizadas (Balões, Fogos, Confetes e Itens) */}
      <PartyEffectsOverlay effects={activePartyEffects} />
      <ActivityToastStack toasts={activityToasts} onDismiss={dismissActivityToast} />

      {/* Capa do álbum desfocada; troca com crossfade quando a faixa muda. */}
      <AlbumBackdrop src={roomState.playback.thumbnail} theme={theme} />

      {/* Cabeçalho da Sala com o Ícone Oficial */}
      <header className="shrink-0 relative z-10 border-b border-zinc-800/80 bg-zinc-900/75 backdrop-blur-md px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleOpenEditRoomName}
            title="Clique para alterar o ícone e nome da party"
            className="relative group transition cursor-pointer shrink-0"
          >
            {roomState.roomIcon ? (
              <img
                src={roomState.roomIcon}
                alt={roomState.roomName}
                className="w-10 h-10 rounded-2xl object-cover border border-red-500/40 bg-zinc-800 shadow-md group-hover:brightness-110 transition"
              />
            ) : (
              <PartyTogetherLogo className="w-10 h-10" iconSize="w-5 h-5" />
            )}
            <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-400 group-hover:text-red-400 transition shadow">
              <Pencil className="w-2.5 h-2.5" />
            </span>
          </button>
          <div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenEditRoomName}
                title="Clique para alterar o nome e ícone da party"
                className="font-bold text-base text-white hover:text-red-400 inline-flex items-center gap-1.5 px-1.5 py-0.5 -ml-1.5 rounded-lg hover:bg-zinc-800 transition cursor-pointer text-left group"
              >
                <span className="truncate max-w-[180px] sm:max-w-xs md:max-w-md">{roomState.roomName}</span>
                <Pencil className="w-3.5 h-3.5 text-zinc-400 group-hover:text-red-400 shrink-0" />
              </button>
              <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-mono">
                {roomState.roomId}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-red-950 text-red-300 border border-red-800/60">
                PIN: {roomState.pinCode}
              </span>
            </div>
            <p className="text-xs text-zinc-400 flex items-center flex-wrap gap-1.5">
              <span>Anfitrião: <strong className="text-zinc-200">{roomState.hostName}</strong></span>
              <span>•</span>
              <span>{(roomState.members || []).length} na festa</span>
              <span>•</span>
              <span
                className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[11px] font-bold text-amber-500 dark:text-amber-300"
                title="Sua pontuação acumulada nesta festa"
              >
                Sua pontuação: {myPartyScore} pts
              </span>
              {partyKing && (
                <>
                  <span>•</span>
                  <span
                    className="inline-flex items-center gap-1 rounded-full border border-amber-500/50 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-400"
                    title="Usuário que mais interagiu no chat, adicionou músicas, votou e animou a festa"
                  >
                    <Crown className="h-3 w-3 text-amber-400" />
                    Rei da Festa: {partyKing.name} ({partyKing.score} pts)
                  </span>
                </>
              )}
            </p>
            {roomState.roomDescription && (
              <p className="text-[11px] font-medium text-amber-600 dark:text-amber-300/90 mt-0.5 line-clamp-2 max-w-md" title={roomState.roomDescription}>
                ✨ {roomState.roomDescription}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('chat');
              if (!roomState?.themePoll) {
                setShowPollCreator(true);
              }
            }}
            title="Criar ou votar em uma enquete para mudar o tema da party"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-amber-600 dark:text-amber-300 border border-zinc-200 dark:border-zinc-700/60 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Enquete</span>
          </button>
          <button
            onClick={handleInstallApp}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-transparent shadow-sm"
            title="Instalar o app ou ver opções de sidebar"
          >
            <Download className="w-3.5 h-3.5" /> {installPrompt ? 'Instalar' : 'Adicionar'}
          </button>

          {/* Botão de alternância Dark / White Mode */}
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Alternar para Modo Claro (White mode)' : 'Alternar para Modo Escuro (Dark mode)'}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-amber-500 dark:text-amber-300 border border-zinc-200 dark:border-zinc-700/60 shadow-sm"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden sm:inline">Modo Claro</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden sm:inline">Modo Escuro</span>
              </>
            )}
          </button>
          <button
            onClick={openNewsPanel}
            title="Novidades"
            aria-label="Abrir novidades"
            className="relative rounded-xl p-2 text-amber-500 dark:text-amber-300 cursor-pointer transition bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-transparent shadow-sm"
          >
            <Bell className="h-4 w-4" />
            {hasUnseenNews && (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
            )}
          </button>
          <button
            onClick={() => {
              const inviteUrl = new URL(window.location.href);
              inviteUrl.search = new URLSearchParams({ room: roomState.roomId, pin: roomState.pinCode }).toString();
              const currentTrack = roomState.playback?.videoId && roomState.playback?.title
                ? `\n🎵 Tocando agora: ${cleanTrackTitle(roomState.playback.title)}${roomState.playback.artist ? ` — ${cleanArtistName(roomState.playback.artist)}` : ''}`
                : '';
              const inviteMessage = `🎉 Vem ouvir música comigo na party "${roomState.roomName}"!${currentTrack}\n🔑 Sala: ${roomState.roomId} | PIN: ${roomState.pinCode}\n👉 ${inviteUrl.toString()}`;
              const markCopied = () => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              };
              if (navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(inviteMessage).then(markCopied).catch(() => window.prompt('Copie o convite da party:', inviteMessage));
              } else {
                window.prompt('Copie o convite da party:', inviteMessage);
              }
            }}
            title="Copiar convite personalizado da party"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700/60 shadow-sm"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            {copied ? 'Copiado!' : 'Convidar'}
          </button>

          <button
            onClick={leaveRoom}
            title={isHost ? 'Sair da sala (mantém a sala aberta para retorno)' : 'Sair da sala'}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-zinc-200 dark:border-zinc-800 shadow-sm"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair
          </button>

          {isHost && (
            <button
              onClick={deleteRoom}
              title="Excluir sala permanentemente para todos"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer bg-white hover:bg-red-50 text-red-600 border border-red-200 dark:bg-red-950/40 dark:hover:bg-red-900/60 dark:text-red-400 dark:border-red-900/50 shadow-sm"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Deletar
            </button>
          )}
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="relative z-10 flex-1 min-h-0 max-w-6xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Coluna Esquerda: Player Sincronizado + Participantes com Avatares Fofos */}
        <div className="lg:col-span-5 flex flex-col gap-4 min-h-0 lg:h-full">
          <div className="bg-zinc-900/90 backdrop-blur-md border border-zinc-800 rounded-3xl p-4 sm:p-5 flex flex-col items-center text-center relative overflow-hidden shadow-xl shrink-0">
            {/* Desbloqueio de Áudio para Convidados */}
            {!isHost && !audioUnlocked && (
              <div className="absolute inset-0 z-20 bg-zinc-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6">
                <PartyTogetherLogo className="w-14 h-14 mb-4 animate-bounce" iconSize="w-8 h-8" />
                <h3 className="font-bold text-lg mb-1">A festa está rolando ao vivo!</h3>
                <p className="text-xs text-zinc-400 mb-5">
                  Clique abaixo para ativar o som no seu navegador e sincronizar com o anfitrião.
                </p>
                <button
                  onClick={() => setAudioUnlocked(true)}
                  className="px-6 py-3 bg-gradient-to-r from-red-600 to-rose-600 hover:brightness-110 text-white font-bold rounded-full shadow-lg shadow-red-600/30 transition cursor-pointer"
                >
                  🔊 Sincronizar e Ouvir Agora
                </button>
              </div>
            )}

            {/* Container do YouTube IFrame Player mantido sempre no DOM */}
            <div className="w-full max-w-[440px] lg:max-w-none aspect-video max-h-[34vh] lg:max-h-[28vh] rounded-2xl overflow-hidden bg-zinc-950 mb-3 sm:mb-4 border border-zinc-800 shadow-inner flex items-center justify-center relative">
              <div id="yt-music-player" className={`w-full h-full ${roomState.playback.videoId ? 'block' : 'hidden'}`}></div>
              {!roomState.playback.videoId && (
                <div className="flex flex-col items-center justify-center p-6 text-zinc-500 absolute inset-0">
                  <PartyTogetherLogo className="w-12 h-12 mb-3 opacity-80" iconSize="w-6 h-6" />
                  <p className="text-xs font-medium text-zinc-400">
                    Use a aba &ldquo;Buscar Música&rdquo; ao lado para escolher a primeira faixa!
                  </p>
                </div>
              )}
            </div>

            {roomState.playback.addedBy && (() => {
              const addedByMember = (roomState.members || []).find(
                (member) =>
                  (roomState.playback.addedById && member.id === roomState.playback.addedById) ||
                  member.name === roomState.playback.addedBy
              );
              const addedByColor =
                addedByMember?.color ||
                getUserColor(roomState.playback.addedById || roomState.playback.addedBy);
              return (
                <span
                  className="text-[11px] uppercase tracking-wider font-semibold mb-1 flex items-center gap-1"
                  style={{ color: addedByColor }}
                >
                  <Sparkles className="w-3 h-3" /> Escolhida por {roomState.playback.addedBy}
                </span>
              );
            })()}
            <h3 className="text-xl font-bold line-clamp-1">{cleanTrackTitle(roomState.playback.title)}</h3>
            <p className="text-sm text-zinc-400 mb-4">{cleanArtistName(roomState.playback.artist)}</p>

            {/* Barra de Progresso Interativa para o Anfitrião */}
            <div
              className={`w-full mb-4 select-none ${isHost ? 'cursor-pointer group' : ''}`}
              onClick={isHost ? handleProgressBarSeek : undefined}
              title={isHost ? 'Clique em qualquer momento para avançar ou retroceder o vídeo' : undefined}
            >
              <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden relative group-hover:h-2.5 transition-all">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-amber-500 transition-all duration-150"
                  style={{
                    width: `${duration ? Math.min(100, (localProgress / duration) * 100) : 0}%`
                  }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-zinc-500 mt-1 font-mono">
                <span>{formatTime(localProgress)}</span>
                {isHost && (
                  <span className="text-[10px] text-amber-400/80 hidden group-hover:inline">
                    Barra do YouTube (Anfitrião)
                  </span>
                )}
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Banner de Contagem Regressiva para Pular Música (30s) */}
            {Boolean(roomState.playback?.videoId && roomState.playback?.skipTimerEndsAt && skipCountdownSeconds > 0) && (
              <div className="w-full mb-3 p-3 rounded-2xl bg-amber-950/80 border border-amber-600/70 text-amber-200 shadow-lg flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                    <Timer className="w-4 h-4 text-amber-400 shrink-0 animate-spin" style={{ animationDuration: '3s' }} />
                    <span>A maioria votou para pular a música!</span>
                  </div>
                  <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-amber-500 text-zinc-950 font-mono">
                    {skipCountdownSeconds}s
                  </span>
                </div>
                <div className="w-full h-1.5 bg-amber-950 rounded-full overflow-hidden border border-amber-800/60">
                  <div
                    className="h-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${Math.max(0, Math.min(100, (skipCountdownSeconds / 30) * 100))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-amber-300/90">
                  <span>Passando para a próxima faixa em {skipCountdownSeconds}s...</span>
                  <div className="flex items-center gap-2">
                    {(roomState.playback.skipVoters || []).includes(userId) && (
                      <button
                        type="button"
                        onClick={handleVoteSkipTrack}
                        className="underline hover:text-white cursor-pointer font-semibold"
                        title="Retirar seu voto cancela o timer caso a contagem caia abaixo da maioria"
                      >
                        Cancelar meu voto
                      </button>
                    )}
                    {isHost && (
                      <button
                        type="button"
                        onClick={handleSkipNext}
                        className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-zinc-950 font-bold cursor-pointer"
                        title="Pular imediatamente sem esperar os 30s"
                      >
                        Pular agora
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Controles do Player */}
            <div className="w-full flex flex-wrap items-center justify-center sm:justify-between gap-2 sm:gap-3 pt-2 border-t border-zinc-800/80">
              {isHost ? (
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    onClick={handleTogglePlay}
                    disabled={!roomState.playback.videoId}
                    className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-red-600 hover:bg-red-500 disabled:opacity-40 flex items-center justify-center text-white shadow-md transition cursor-pointer shrink-0"
                    title="Play / Pause para toda a sala"
                  >
                    {roomState.playback.isPlaying ? (
                      <Pause className="w-4 h-4 sm:w-5 sm:h-5" />
                    ) : (
                      <Play className="w-4 h-4 sm:w-5 sm:h-5 ml-0.5" />
                    )}
                  </button>
                  <button
                    onClick={handleSkipNext}
                    disabled={roomState.queue.length === 0}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 disabled:opacity-40 flex items-center justify-center text-zinc-800 dark:text-white border border-zinc-200 dark:border-transparent transition cursor-pointer shadow-sm shrink-0"
                    title="Pular para a próxima música da fila"
                  >
                    <SkipForward className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                  <span className="text-[10px] sm:text-[11px] text-amber-400 font-medium flex items-center gap-1 ml-0.5 sm:ml-1 whitespace-nowrap">
                    <Crown className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" /> Anfitrião
                  </span>
                </div>
              ) : (
                <div className="text-[11px] sm:text-xs text-zinc-400 flex items-center gap-1.5 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <span className="truncate">Sincronizado com {roomState.hostName}</span>
                </div>
              )}

              {/* Botão de Votação Democrática para pular Música */}
              {roomState.playback?.videoId && (
                <button
                  type="button"
                  onClick={handleVoteSkipTrack}
                  className={`flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border text-[11px] sm:text-xs font-semibold transition cursor-pointer shadow-sm shrink-0 ${
                    (roomState.playback.skipVoters || []).includes(userId)
                      ? 'bg-white hover:bg-amber-50 border-amber-400 text-amber-600 dark:bg-amber-950/70 dark:hover:bg-amber-900/80 dark:border-amber-500/70 dark:text-amber-300'
                      : 'bg-white hover:bg-zinc-50 border-zinc-200 text-zinc-700 hover:text-zinc-900 dark:bg-zinc-800/90 dark:hover:bg-zinc-700/90 dark:border-zinc-700/70 dark:text-zinc-300 dark:hover:text-white'
                  }`}
                  title={
                    (roomState.playback.skipVoters || []).includes(userId)
                      ? 'Você votou para pular a música. Clique para retirar seu voto.'
                      : 'Votar democraticamente para pular esta música (quando a maioria votar, inicia timer de 30s)'
                  }
                >
                  <ThumbsDown className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 ${(roomState.playback.skipVoters || []).includes(userId) ? 'text-amber-500 dark:text-amber-400' : 'text-zinc-500 dark:text-zinc-400'}`} />
                  <span>
                    {(roomState.playback.skipVoters || []).includes(userId) ? 'Votado p/ pular' : 'Pular'}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full bg-zinc-100 text-zinc-700 dark:bg-zinc-950/80 dark:text-zinc-300 text-[10px] font-mono border border-zinc-200 dark:border-transparent">
                    {(roomState.playback.skipVoters || []).length}/{getMajorityCount((roomState.members || []).length || 1)}
                  </span>
                </button>
              )}

              {/* Volume Local (em telas >= sm fica nesta linha) */}
              <div className="hidden sm:flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    const nextMute = !isMuted;
                    setIsMuted(nextMute);
                    if (playerRef.current && playerRef.current.setVolume) {
                      playerRef.current.setVolume(nextMute ? 0 : volume);
                    }
                  }}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-20 accent-red-600 cursor-pointer"
                />
              </div>
            </div>

            <div className="w-full mt-3 flex items-center justify-between sm:justify-end gap-2">
              {/* Volume Local (em telas menores fica alinhado na mesma linha do botão Sincronizar player) */}
              <div className="flex sm:hidden items-center gap-1.5 shrink-0">
                <button
                  onClick={() => {
                    const nextMute = !isMuted;
                    setIsMuted(nextMute);
                    if (playerRef.current && playerRef.current.setVolume) {
                      playerRef.current.setVolume(nextMute ? 0 : volume);
                    }
                  }}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-20 accent-red-600 cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-2">
                {syncStatusMsg && (
                  <span className="text-[11px] font-semibold text-emerald-400">
                    {syncStatusMsg}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleResyncPlayer}
                  disabled={!roomState.playback.videoId || isResyncingPlayer}
                  title={
                    isHost
                      ? 'Recarregar a música atual e sincronizar o player para você e todos os participantes da sala'
                      : 'Recarregar a música atual e sincronizar este player com a sala'
                  }
                  className="flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white hover:bg-zinc-50 dark:bg-zinc-950/80 dark:hover:bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition hover:border-red-500/60 hover:text-red-500 dark:hover:text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer shadow-sm shrink-0"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isResyncingPlayer ? 'animate-spin text-red-400' : ''}`} />
                  {isResyncingPlayer ? 'Sincronizando...' : 'Sincronizar player'}
                </button>
              </div>
            </div>

            {/* Barra de Animações de Festa (Balões, Fogos, Confetes e Itens) */}
            <div className="w-full mt-3 pt-2.5 border-t border-zinc-800/70 flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Animar festa:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {PARTY_EFFECT_TYPES.map((effect) => (
                  <button
                    key={effect.id}
                    type="button"
                    disabled={effectCooldown}
                    onClick={() => handleTriggerPartyEffect(effect.id)}
                    title={`Soltar ${effect.label.toLowerCase()} na tela de todos os participantes`}
                    className="flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white hover:bg-zinc-50 dark:bg-zinc-950/80 dark:hover:bg-zinc-800 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 transition hover:border-amber-500/60 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                  >
                    <span className="text-sm leading-none">{effect.emoji}</span>
                    <span className="hidden sm:inline">{effect.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Lista de Participantes com Fotos Fofas Aleatórias e Status Online */}
          <div className="bg-zinc-900/90 backdrop-blur-md border border-zinc-800 rounded-3xl p-4 sm:p-5 shadow-xl flex-1 min-h-[140px] flex flex-col overflow-hidden">
            <h4 className="shrink-0 text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-red-500" /> Galera na Party ({(roomState.members || []).length})
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-500">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> online
              </span>
            </h4>
            <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2 flex flex-wrap content-start items-start gap-3.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(roomState.members || []).map((m) => {
                const isSelf = m.id === userId;
                const isKing = Boolean(partyKing && partyKing.id === m.id);
                const memberScore = getActivePartyScore(roomState, m.id);
                const tooltipText = [
                  `${m.name}${isSelf ? ' (Você)' : ''}`,
                  m.isHost ? 'Anfitrião' : null,
                  isKing ? '👑 Rei da Festa' : null,
                  `${memberScore} pts`,
                  isSelf ? 'Clique para editar perfil' : 'Clique para marcar no chat'
                ].filter(Boolean).join(' • ');

                return (
                  <div key={m.id} className="group relative flex w-14 flex-col items-center">
                    <button
                      type="button"
                      onClick={() => (isSelf ? handleOpenEditName() : handleMentionUserInChat(m.name))}
                      title={tooltipText}
                      aria-label={tooltipText}
                      className={`relative rounded-full p-0.5 transition-transform hover:scale-105 focus:outline-none cursor-pointer ${
                        isKing
                          ? 'ring-2 ring-amber-400 shadow-lg shadow-amber-500/20'
                          : isSelf
                            ? 'ring-2 ring-red-500/80'
                            : 'ring-2 ring-zinc-700/80 hover:ring-zinc-500'
                      }`}
                    >
                      <img
                        src={m.avatar || getRandomCuteAvatar(m.name)}
                        alt={m.name}
                        className="w-11 h-11 rounded-full bg-zinc-800 object-cover"
                      />
                      <span
                        className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-zinc-900 border border-emerald-300"
                        title="Online na festa"
                      />
                      {(isKing || m.isHost) && (
                        <span
                          className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-zinc-900 border border-amber-400/70 shadow"
                          title={isKing ? 'Rei da Festa' : 'Anfitrião da Party'}
                        >
                          <Crown className="w-2.5 h-2.5 text-amber-400" />
                        </span>
                      )}
                    </button>
                    <span
                      className={`mt-1.5 w-full truncate text-center text-[11px] font-semibold leading-tight ${
                        isKing
                          ? 'text-amber-300'
                          : isSelf
                            ? 'text-red-300'
                            : 'text-zinc-300'
                      }`}
                      title={m.name}
                    >
                      {m.name}
                    </span>
                    {isHost && m.id !== userId && (
                      <button
                        type="button"
                        title={`Remover ${m.name} da party`}
                        onClick={() => handleHostProcessGuestAction({ type: 'KICK_MEMBER', userId: m.id, senderId: userId })}
                        className="absolute -top-1 left-0 hidden group-hover:flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-white shadow hover:bg-red-500 cursor-pointer"
                        aria-label={`Remover ${m.name} da party`}
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Coluna Direita: Abas (Buscar Música | Fila Colaborativa | BetterLyrics) */}
        <div className="lg:col-span-7 flex h-[520px] sm:h-[580px] lg:h-full lg:min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/90 p-4 sm:p-5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between border-b border-zinc-800 pb-3.5 mb-4 gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('search')}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm ${activeTab === 'search'
                  ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                  : 'bg-white hover:bg-zinc-50 dark:bg-zinc-950 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white border border-zinc-200 dark:border-zinc-800'
                  }`}
              >
                <Search className="w-3.5 h-3.5" /> Buscar Música
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('queue')}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm ${activeTab === 'queue'
                  ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                  : 'bg-white hover:bg-zinc-50 dark:bg-zinc-950 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white border border-zinc-200 dark:border-zinc-800'
                  }`}
              >
                <ListMusic className="w-3.5 h-3.5" /> Playlist ({roomState.playlist?.length ?? roomState.queue.length})
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('lyrics')}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm ${activeTab === 'lyrics'
                  ? 'bg-gradient-to-r from-red-600 to-amber-600 text-white shadow-md shadow-red-600/20'
                  : 'bg-white hover:bg-zinc-50 dark:bg-zinc-950 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white border border-zinc-200 dark:border-zinc-800'
                  }`}
              >
                <Mic2 className="w-3.5 h-3.5" /> Letra (BetterLyrics)
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className={`relative px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm ${activeTab === 'chat'
                  ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                  : 'bg-white hover:bg-zinc-50 dark:bg-zinc-950 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white border border-zinc-200 dark:border-zinc-800'
                  }`}
              >
                <MessageCircle className="w-3.5 h-3.5" /> Chat ({roomState.chat?.length || 0})
                {unreadChatCount > 0 && activeTab !== 'chat' && (
                  <span
                    className={`inline-flex items-center justify-center min-w-5 h-5 px-1 text-[10px] font-black rounded-full shadow-lg animate-pulse border border-zinc-900 ${
                      unreadMentionCount > 0
                        ? 'bg-amber-400 text-zinc-950 shadow-amber-500/50'
                        : 'bg-red-600 text-white shadow-red-600/50'
                    }`}
                    title={unreadMentionCount > 0 ? `Você foi marcado (${unreadMentionCount})` : undefined}
                  >
                    {unreadMentionCount > 0 ? `@ ${unreadChatCount > 99 ? '99+' : unreadChatCount}` : (unreadChatCount > 99 ? '99+' : unreadChatCount)}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* ABA 1: BUSCA DO YOUTUBE MUSIC (INICIA VAZIA) */}
          {activeTab === 'search' && (
            <div className="flex min-h-0 flex-1 flex-col">
              <form onSubmit={handleAddCustomYoutubeUrl} className="flex gap-2 mb-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    placeholder="Digite música, artista ou cole link de vídeo/playlist do YouTube..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    disabled={isImportingPlaylist}
                    className="w-full pl-10 pr-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-red-500 disabled:opacity-60"
                  />
                </div>
                {extractYouTubePlaylistId(searchQuery) ? (
                  <button
                    type="submit"
                    disabled={isImportingPlaylist}
                    className="px-4 py-2.5 bg-gradient-to-r from-red-600 to-amber-600 hover:brightness-110 disabled:opacity-50 text-white text-xs font-bold rounded-xl shrink-0 cursor-pointer transition"
                  >
                    {isImportingPlaylist ? 'Importando...' : 'Importar Playlist'}
                  </button>
                ) : extractYouTubeId(searchQuery) ? (
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl shrink-0 cursor-pointer"
                  >
                    Adicionar Link
                  </button>
                ) : null}
              </form>
              {playlistImportStatus && (
                <div className="mb-3 px-3 py-2 rounded-xl bg-amber-950/50 border border-amber-600/40 text-xs text-amber-200 flex items-center gap-2">
                  {isImportingPlaylist && <Disc3 className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />}
                  <span>{playlistImportStatus}</span>
                </div>
              )}

              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {isSearching ? (
                  <div className="text-center py-14 text-zinc-400 text-sm flex flex-col items-center gap-3">
                    <Disc3 className="w-7 h-7 text-red-500 animate-spin" />
                    <span>Buscando no catálogo do YouTube Music...</span>
                  </div>
                ) : !searchQuery.trim() ? (
                  roomState.playback.videoId && (isLoadingSuggestions || suggestedTracks.length > 0) ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between px-1 pb-1">
                        <span className="text-xs font-semibold text-amber-500 dark:text-amber-400 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Parecidas com &ldquo;{cleanTrackTitle(roomState.playback.title)}&rdquo;</span>
                        </span>
                      </div>
                      {isLoadingSuggestions ? (
                        <div className="text-center py-10 text-zinc-400 text-xs flex flex-col items-center gap-2.5">
                          <Disc3 className="w-6 h-6 text-red-500 animate-spin" />
                          <span>Buscando sugestões parecidas...</span>
                        </div>
                      ) : (
                        suggestedTracks.map((track) => (
                          <div
                            key={track.videoId}
                            className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-zinc-950/90 border border-zinc-800/80 hover:border-zinc-700 transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={track.thumbnail}
                                alt={track.title}
                                className="w-12 h-12 rounded-xl object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold truncate">{track.title}</p>
                                <p className="text-xs text-zinc-400 truncate">
                                  {track.artist}{track.duration ? ` • ${track.duration}` : ''}
                                </p>
                              </div>
                            </div>

                            <button
                              onClick={() => handleAddTrack(track)}
                              disabled={isTrackActive(track.videoId)}
                              className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-600/40 text-xs font-bold transition shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              {isTrackActive(track.videoId) ? 'Já na playlist' : 'Na Fila'}
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-16 text-zinc-500 flex flex-col items-center">
                      <PartyTogetherLogo className="w-12 h-12 mb-3 opacity-60" iconSize="w-6 h-6" />
                      <p className="text-sm font-medium text-zinc-300">
                        Sua playlist colaborativa começa aqui!
                      </p>
                      <p className="text-xs text-zinc-500 mt-1 max-w-xs">
                        Pesquise qualquer música ou artista acima para tocar agora ou adicionar à fila da festa.
                      </p>
                    </div>
                  )
                ) : searchResults.length === 0 ? (
                  <p className="text-center py-12 text-zinc-500 text-sm">
                    Nenhuma música encontrada para &ldquo;{searchQuery}&rdquo;.
                  </p>
                ) : (
                  searchResults.map((track) => (
                    <div
                      key={track.videoId}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-zinc-950/90 border border-zinc-800/80 hover:border-zinc-700 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={track.thumbnail}
                          alt={track.title}
                          className="w-12 h-12 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{track.title}</p>
                          <p className="text-xs text-zinc-400 truncate">
                            {track.artist} • {track.duration}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleAddTrack(track)}
                        disabled={isTrackActive(track.videoId)}
                        className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-600/40 text-xs font-bold transition shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {isTrackActive(track.videoId) ? 'Já na playlist' : !roomState.playback.videoId ? 'Tocar Agora' : 'Na Fila'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ABA 2: PLAYLIST DA FESTA (MANTÉM AS FAIXAS ATÉ O FIM DA SESSÃO) */}
          {activeTab === 'queue' && (
            <div className="min-h-0 flex-1 flex flex-col">
              {isHost && playlistToDisplay.length > 0 && (
                <div className="mb-3 flex items-center justify-between border-b border-zinc-800 pb-2.5">
                  <span className="text-xs text-zinc-400">
                    {playlistToDisplay.length} {playlistToDisplay.length === 1 ? 'música na playlist' : 'músicas na playlist'}
                  </span>
                  <button
                    type="button"
                    onClick={handleClearQueue}
                    title="Limpar todas as músicas da playlist (mantém a faixa atual tocando)"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer bg-red-950/40 hover:bg-red-900/60 text-red-400 border border-red-900/50 shadow-sm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Limpar playlist
                  </button>
                </div>
              )}
              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {playlistToDisplay.length === 0 ? (
                <div className="text-center py-16 text-zinc-500 flex flex-col items-center">
                  <PartyTogetherLogo className="w-12 h-12 mb-3 opacity-60" iconSize="w-6 h-6" />
                  <p className="text-sm font-medium text-zinc-300">A playlist está vazia no momento</p>
                  <button
                    onClick={() => setActiveTab('search')}
                    className="mt-3 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-red-400 font-semibold transition cursor-pointer"
                  >
                    + Buscar músicas no YouTube Music
                  </button>
                </div>
              ) : (
                playlistToDisplay.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 hover:border-zinc-700 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-mono text-zinc-500 w-5 text-center">
                        #{idx + 1}
                      </span>
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        className="w-12 h-12 rounded-xl object-cover shrink-0"
                      />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{item.title}</p>
                          <p className="text-xs text-zinc-400 truncate">
                            {item.artist} • <span className="text-zinc-500">por {item.addedBy}</span>
                          </p>
                        </div>
                      </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.status === 'queued' ? (
                        <>
                          <button
                            onClick={() => handleVoteTrack(item.id)}
                            aria-pressed={(item.voters || []).includes(userId)}
                            title={(item.voters || []).includes(userId) ? 'Retirar curtida' : 'Curtir música'}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${(item.voters || []).includes(userId) ? 'bg-red-950/50 border-red-500/60 text-red-300' : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'}`}
                          >
                            <ThumbsUp className={`w-3.5 h-3.5 ${(item.voters || []).includes(userId) ? 'fill-red-400 text-red-400' : 'text-red-400'}`} />
                            <span>{item.votes || 0}</span>
                          </button>
                          {(isHost || item.addedById === userId || (!item.addedById && item.addedBy === username)) && (
                            <button onClick={() => handleRemoveTrack(item.id)} title="Remover da fila" className="p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-950/40 transition">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </>
                      ) : item.status === 'played' ? (
                        <button
                          onClick={() => handleAddTrack(item)}
                          disabled={isTrackActive(item.videoId)}
                          className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-300 disabled:opacity-50"
                        >
                          {isTrackActive(item.videoId) ? 'Na playlist' : 'Tocar novamente'}
                        </button>
                      ) : (
                        <span className="text-[10px] uppercase tracking-wide font-bold text-emerald-400">Tocando</span>
                      )}
                    </div>
                  </div>
                ))
              )}
              </div>
            </div>
          )}

          {/* ABA 3: LETRAS SINCRONIZADAS ESTILO BETTERLYRICS COM BOTÃO DE TRADUZIR */}
          {activeTab === 'lyrics' && (
            <div
              ref={lyricsContainerRef}
              className="better-lyrics-scroll-area min-h-0 flex-1 overflow-y-auto overflow-x-hidden rounded-2xl border border-zinc-200/80 dark:border-zinc-800/70 bg-gradient-to-b from-white/95 via-zinc-50/80 to-white/95 dark:from-zinc-950/90 dark:via-zinc-950/60 dark:to-zinc-950/90 px-4 sm:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden relative transition-colors"
            >
              {/* Barra Superior da Aba Letras: Card de Tradução e Ajuste de Sincronia */}
              {roomState.playback.videoId && (lyricsData.synced.length > 0 || lyricsData.plain) && (
                <div className="lyrics-translation-card sticky top-2 z-20 mx-auto max-w-lg mb-3 flex flex-wrap items-center justify-center sm:justify-between gap-2 p-1.5 px-3 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors">
                  <button
                    type="button"
                    onClick={() => setShowTranslatedLyrics((prev) => !prev)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-sm ${
                      showTranslatedLyrics
                        ? 'bg-amber-500 text-white border border-amber-600 shadow-amber-500/20 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/60'
                        : 'bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 hover:text-zinc-900 dark:text-zinc-200 dark:hover:text-white border border-zinc-200 dark:border-zinc-700'
                    }`}
                    title={showTranslatedLyrics ? 'Ver letra original' : 'Traduzir letra com BetterLyrics'}
                  >
                    <Languages className={`w-3.5 h-3.5 ${showTranslatedLyrics ? 'text-white dark:text-amber-300' : 'text-amber-500 dark:text-amber-400'}`} />
                    <span>{showTranslatedLyrics ? 'Ver Original' : 'Traduzir Letras'}</span>
                  </button>

                  {lyricsData.synced.length > 0 && (
                    <div className="flex items-center gap-1" title="Ajustar sincronização da letra (atrasar ou adiantar)">
                      <button
                        type="button"
                        onClick={() => setLyricsOffset((prev) => Math.max(-10, Number((prev - 0.5).toFixed(1))))}
                        className="px-2 py-1 rounded-lg text-xs font-bold bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 transition cursor-pointer shadow-sm"
                        title="Diminuir velocidade / atrasar letra (-0.5s)"
                      >
                        -0.5s
                      </button>
                      <button
                        type="button"
                        onClick={() => setLyricsOffset(0)}
                        className="min-w-[44px] px-1.5 py-1 rounded-lg text-[11px] font-mono font-semibold text-center bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-950 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 transition cursor-pointer"
                        title="Clique para zerar o ajuste de sincronia"
                      >
                        {lyricsOffset > 0 ? `+${lyricsOffset.toFixed(1)}s` : `${lyricsOffset.toFixed(1)}s`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setLyricsOffset((prev) => Math.min(10, Number((prev + 0.5).toFixed(1))))}
                        className="px-2 py-1 rounded-lg text-xs font-bold bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 transition cursor-pointer shadow-sm"
                        title="Acelerar / adiantar letra (+0.5s)"
                      >
                        +0.5s
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium hidden sm:inline">Idioma:</span>
                    <select
                      value={showTranslatedLyrics ? translationData.targetLang : 'original'}
                      onChange={(e) => {
                        const selected = e.target.value;
                        if (selected === 'original') {
                          setShowTranslatedLyrics(false);
                        } else {
                          setTranslationData((prev) => ({ ...prev, targetLang: selected }));
                          setShowTranslatedLyrics(true);
                        }
                      }}
                      className="bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-amber-500 cursor-pointer font-medium shadow-sm transition"
                    >
                      <option value="original">🎵 Original</option>
                      {SUPPORTED_LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.flag} {lang.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {!roomState.playback.videoId ? (
                <div className="text-center py-16 text-zinc-500 flex flex-col items-center">
                  <Mic2 className="w-10 h-10 mb-2 opacity-40 text-red-400" />
                  <p className="text-sm">Escolha uma música para ver a letra sincronizada aqui!</p>
                </div>
              ) : lyricsData.loading ? (
                <div className="text-center py-16 text-zinc-400 flex flex-col items-center gap-3">
                  <Disc3 className="w-7 h-7 text-red-500 animate-spin" />
                  <span className="text-sm">Sincronizando letra de &ldquo;{cleanTrackTitle(roomState.playback.title)}&rdquo;...</span>
                </div>
              ) : showTranslatedLyrics ? (
                translationData.loading || (translationData.videoId !== roomState.playback.videoId && !translationData.error) ? (
                  <div className="text-center py-16 text-zinc-400 flex flex-col items-center gap-3">
                    <Disc3 className="w-7 h-7 text-amber-500 animate-spin" />
                    <span className="text-sm">Traduzindo letra via BetterLyrics para &ldquo;{cleanTrackTitle(roomState.playback.title)}&rdquo;...</span>
                  </div>
                ) : translationData.videoId === roomState.playback.videoId && translationData.synced.length > 0 ? (
                  <SyncedTranslatedLyricsList
                    lines={translationData.synced}
                    activeIndex={activeLyricIndex}
                    isHost={isHost}
                    activeLineRef={activeLyricRef}
                    seekRef={seekLyricRef}
                  />
                ) : translationData.videoId === roomState.playback.videoId && translationData.plain ? (
                  <div className="better-lyrics-plain mx-auto max-w-2xl whitespace-pre-line break-words px-4 text-center">
                    <div className="mb-4 text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 rounded-xl px-3 py-2">
                      Tradução estática da letra (esta faixa não possui marcação de tempo):
                    </div>
                    {translationData.plain}
                  </div>
                ) : (
                  <div className="text-center py-16 text-zinc-500">
                    <Languages className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">{translationData.error || 'Tradução não disponível para esta música.'}</p>
                  </div>
                )
              ) : lyricsData.synced.length > 0 ? (
                <SyncedLyricsList
                  lines={lyricsData.synced}
                  activeIndex={activeLyricIndex}
                  isHost={isHost}
                  activeLineRef={activeLyricRef}
                  seekRef={seekLyricRef}
                />
              ) : lyricsData.plain ? (
                <div className="better-lyrics-plain mx-auto max-w-2xl whitespace-pre-line break-words px-4 text-center">
                  <div className="mb-4 text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 rounded-xl px-3 py-2">
                    Letra estática (esta faixa não possui marcação de tempo linha a linha):
                  </div>
                  {lyricsData.plain}
                </div>
              ) : (
                <div className="text-center py-16 text-zinc-500">
                  <Mic2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">{lyricsData.error || 'Letra não encontrada para esta faixa.'}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2">
                <span className="text-xs text-zinc-500">{roomState.chat?.length || 0}/{MAX_CHAT_MESSAGES} mensagens</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPollCreator((open) => !open)}
                    title="Criar uma enquete para sugerir um novo tema para a party"
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer border ${
                      showPollCreator
                        ? 'border-amber-500/60 bg-amber-500/20 text-amber-300'
                        : 'border-zinc-800 bg-zinc-950 text-amber-400 hover:bg-zinc-800'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Enquete</span>
                  </button>
                  {isHost && (roomState.chat?.length || 0) > 0 && (
                    <button
                      type="button"
                      onClick={handleClearChat}
                      title="Limpar todas as mensagens do chat (somente administrador)"
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer border border-red-900/50 bg-red-950/40 hover:bg-red-900/60 text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Limpar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsChatMuted((muted) => {
                        const next = !muted;
                        try {
                          localStorage.setItem('party_chat_muted', String(next));
                        } catch {}
                        return next;
                      });
                    }}
                    title={isChatMuted ? 'Ativar alerta sonoro de novas mensagens' : 'Silenciar alerta sonoro de novas mensagens'}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer border ${
                      isChatMuted
                        ? 'border-zinc-800 bg-zinc-950 text-zinc-500 hover:text-zinc-300'
                        : 'border-red-500/40 bg-red-600/10 text-red-400 hover:bg-red-600/20'
                    }`}
                  >
                    {isChatMuted ? (
                      <>
                        <BellOff className="w-3.5 h-3.5 text-zinc-500" />
                        <span>Silenciado</span>
                      </>
                    ) : (
                      <>
                        <Bell className="w-3.5 h-3.5 text-red-400" />
                        <span>Som ativo</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Criador de Enquete de Tema */}
              {showPollCreator && (
                <form onSubmit={handleCreateThemePoll} className="mb-3 rounded-2xl border border-amber-500/40 bg-zinc-950/90 p-3 space-y-2.5 shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Nova Enquete de Tema da Party
                    </span>
                    <button type="button" onClick={() => setShowPollCreator(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {PARTY_THEME_SUGGESTIONS.slice(0, 6).map((themeItem) => (
                      <button
                        key={themeItem.name}
                        type="button"
                        onClick={() => {
                          setPollOptionsInput((prev) => {
                            if (prev.includes(themeItem.name)) return prev;
                            const emptyIdx = prev.findIndex((o) => !o.trim());
                            if (emptyIdx !== -1) {
                              const copy = [...prev];
                              copy[emptyIdx] = themeItem.name;
                              return copy;
                            }
                            if (prev.length < 4) return [...prev, themeItem.name];
                            return [...prev.slice(0, 3), themeItem.name];
                          });
                        }}
                        className="px-2 py-0.5 rounded-lg text-[10px] font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 cursor-pointer"
                      >
                        + {themeItem.name}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    {pollOptionsInput.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const next = [...pollOptionsInput];
                            next[idx] = e.target.value;
                            setPollOptionsInput(next);
                          }}
                          maxLength={50}
                          placeholder={`Opção de tema ${idx + 1}...`}
                          className="flex-1 px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs focus:outline-none focus:border-amber-500"
                        />
                        {pollOptionsInput.length > 2 && (
                          <button
                            type="button"
                            onClick={() => setPollOptionsInput((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer"
                            title="Remover opção"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    {pollOptionsInput.length < 4 ? (
                      <button
                        type="button"
                        onClick={() => setPollOptionsInput((prev) => [...prev, ''])}
                        className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
                      >
                        + Adicionar opção
                      </button>
                    ) : <span />}
                    <button
                      type="submit"
                      disabled={pollOptionsInput.filter((o) => o.trim()).length < 2}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer transition"
                    >
                      Iniciar Enquete
                    </button>
                  </div>
                </form>
              )}

              {/* Enquete de Tema Ativa */}
              {roomState.themePoll && (
                <div className="mb-3 rounded-2xl border border-amber-500/50 bg-zinc-950/90 p-3 space-y-2 shadow-md">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" /> Enquete: Próximo tema da party
                      </p>
                      <p className="text-[10px] text-zinc-400">Criada por {roomState.themePoll.createdBy} • Clique para votar</p>
                    </div>
                    {(isHost || roomState.themePoll.createdById === userId) && (
                      <button
                        type="button"
                        onClick={handleCloseThemePoll}
                        title="Encerrar enquete"
                        className="p-1 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-zinc-800 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {(() => {
                      const totalVotes = (roomState.themePoll.options || []).reduce((acc, o) => acc + (o.voters?.length || 0), 0);
                      return (roomState.themePoll.options || []).map((opt) => {
                        const votes = opt.voters?.length || 0;
                        const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
                        const hasVoted = (opt.voters || []).includes(userId);
                        return (
                          <div key={opt.id} className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleVoteThemePoll(opt.id)}
                              className={`relative flex-1 overflow-hidden rounded-xl border px-3 py-1.5 text-left text-xs transition cursor-pointer ${
                                hasVoted
                                  ? 'border-amber-500 bg-amber-500/15 font-bold text-amber-300'
                                  : 'border-zinc-800 bg-zinc-900/80 hover:border-zinc-700 text-zinc-200'
                              }`}
                            >
                              <div
                                className="absolute inset-y-0 left-0 bg-amber-500/20 transition-all duration-300 pointer-events-none"
                                style={{ width: `${pct}%` }}
                              />
                              <div className="relative z-10 flex items-center justify-between gap-2">
                                <span className="truncate">{opt.label}</span>
                                <span className="text-[10px] font-mono shrink-0">
                                  {votes} ({pct}%)
                                </span>
                              </div>
                            </button>
                            {isHost && (
                              <button
                                type="button"
                                onClick={() => handleApplyThemePoll(opt.id)}
                                title={`Alterar o tema da festa para "${opt.label}"`}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold shrink-0 cursor-pointer transition"
                              >
                                Aplicar
                              </button>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>
              )}
              <div className="relative min-h-0 flex-1">
                <div
                  ref={chatMessagesContainerRef}
                  onScroll={handleChatScroll}
                  className="h-full space-y-3 overflow-y-auto pr-1 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {(roomState.chat || []).length === 0 ? (
                    <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-zinc-500 text-sm">
                      <MessageCircle className="w-8 h-8 mb-2 opacity-50" />
                      <p>O chat da party começa por aqui.</p>
                    </div>
                  ) : (
                    (roomState.chat || []).map((message) => (
                      <ChatMessageBubble
                        key={message.id}
                        message={message}
                        isAuthor={message.senderId === userId && message.senderId !== 'system'}
                        isPartyKing={Boolean(partyKing && message.senderId === partyKing.id)}
                        currentUserId={userId}
                        currentUsername={username}
                        onMentionUser={handleMentionUserInChat}
                        onEdit={handleEditChatMessage}
                        onDelete={handleDeleteChatMessage}
                        onReact={handleReactChatMessage}
                      />
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>

                {(!isChatAtBottom || hasNewMessagesBelow) && (
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
                    <button
                      type="button"
                      onClick={() => scrollChatToBottom('smooth')}
                      className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800/95 hover:bg-zinc-700 text-white text-xs font-semibold backdrop-blur-md border border-zinc-700 shadow-xl transition-all cursor-pointer animate-in fade-in zoom-in-95 duration-150"
                    >
                      <ChevronDown className={`w-3.5 h-3.5 ${hasNewMessagesBelow ? 'text-red-400' : 'text-zinc-400'}`} />
                      <span>{hasNewMessagesBelow ? 'Novas mensagens' : 'Ir para o final'}</span>
                      {hasNewMessagesBelow && (
                        <span className="flex h-2 w-2 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                        </span>
                      )}
                    </button>
                  </div>
                )}
              </div>
              <div className="border-t border-zinc-800 pt-3">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  {CHAT_REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleAppendEmojiToChat(emoji)}
                      title={`Inserir ${emoji} na mensagem (clique em Enviar ou pressione Enter)`}
                      className="px-2 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-base cursor-pointer"
                      aria-label={`Inserir ${emoji} na mensagem`}
                    >
                      {emoji}
                    </button>
                  ))}
                  <button type="button" onClick={() => { setShowGifInput((open) => !open); setChatError(''); }} className={`rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer ${showGifInput ? 'bg-red-600 text-white' : 'bg-zinc-950 text-zinc-300 hover:bg-zinc-800'}`}>
                    GIF
                  </button>
                </div>
                {chatError && !showGifInput && <p className="mb-2 text-xs text-red-300">{chatError}</p>}
                <div className="relative">
                  {mentionQuery !== null && mentionCandidates.length > 0 && (
                    <div
                      className="absolute bottom-full left-0 right-0 mb-2 max-h-44 overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-900/95 p-1.5 shadow-2xl backdrop-blur-md z-20"
                      role="listbox"
                      aria-label="Marcar usuário"
                    >
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Marcar participante
                      </div>
                      {mentionCandidates.map((candidate, idx) => {
                        const isHighlighted = idx === Math.min(mentionHighlightIndex, mentionCandidates.length - 1);
                        const candidateScore = getActivePartyScore(roomState, candidate.id);
                        return (
                          <button
                            key={candidate.id}
                            type="button"
                            onMouseDown={(event) => {
                              event.preventDefault();
                              handleSelectMentionCandidate(candidate.name);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                              isHighlighted
                                ? 'bg-amber-500/20 text-amber-200'
                                : 'text-zinc-200 hover:bg-zinc-800'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <img
                                src={candidate.avatar || getRandomCuteAvatar(candidate.name)}
                                alt=""
                                className="h-5 w-5 rounded-full object-cover bg-zinc-800 shrink-0"
                              />
                              <span className="font-semibold truncate">@{candidate.name}</span>
                            </span>
                            <span className="text-[10px] font-mono text-amber-400/90 shrink-0">
                              {candidateScore} pts
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <form onSubmit={(event) => { event.preventDefault(); handleSendChat(); }} className="flex gap-2">
                    <input
                      ref={chatInputRef}
                      value={chatInput}
                      onChange={(event) => handleChatInputChange(event.target.value)}
                      onKeyDown={(event) => {
                        if (mentionQuery !== null && mentionCandidates.length > 0) {
                          if (event.key === 'ArrowDown') {
                            event.preventDefault();
                            setMentionHighlightIndex((prev) => (prev + 1) % mentionCandidates.length);
                            return;
                          }
                          if (event.key === 'ArrowUp') {
                            event.preventDefault();
                            setMentionHighlightIndex((prev) => (prev - 1 + mentionCandidates.length) % mentionCandidates.length);
                            return;
                          }
                          if (event.key === 'Enter' || event.key === 'Tab') {
                            event.preventDefault();
                            const chosen = mentionCandidates[Math.min(mentionHighlightIndex, mentionCandidates.length - 1)];
                            if (chosen) handleSelectMentionCandidate(chosen.name);
                            return;
                          }
                          if (event.key === 'Escape') {
                            event.preventDefault();
                            setMentionQuery(null);
                            return;
                          }
                        }
                      }}
                      maxLength={MAX_CHAT_CHARACTERS}
                      placeholder="Escreva uma mensagem, use @ para marcar..."
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm focus:outline-none focus:border-red-500"
                    />
                    <span className="self-center text-[10px] text-zinc-600">{chatInput.length}/{MAX_CHAT_CHARACTERS}</span>
                    <button type="submit" disabled={!chatInput.trim()} className="px-4 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white flex items-center gap-2 text-xs font-bold">
                      <Send className="w-4 h-4" /> Enviar
                    </button>
                  </form>
                </div>
                <p className="mt-2 text-[10px] text-zinc-600">Até {MAX_CHAT_CHARACTERS} caracteres por mensagem; GIFs aparecem em formato sticker.</p>
              </div>
            </div>
          )}
        </div>
      </main>
      {activeTab === 'chat' && showGifInput && (
        <TenorGifModal
          query={gifSearchQuery}
          onQueryChange={setGifSearchQuery}
          results={gifResults}
          isSearching={isSearchingGifs}
          error={chatError}
          manualLink={gifInput}
          onManualLinkChange={setGifInput}
          isSending={isSendingGif}
          onChoose={handleSendGif}
          onSendLink={() => handleSendGif()}
          onClose={closeTenorGifModal}
        />
      )}
      {showAvatarTenorModal && (
        <TenorGifModal
          query={gifSearchQuery}
          onQueryChange={setGifSearchQuery}
          results={gifResults}
          isSearching={isSearchingGifs}
          error={avatarTenorError}
          manualLink={gifInput}
          onManualLinkChange={setGifInput}
          isSending={false}
          onChoose={handleSelectAvatarTenorGif}
          onSendLink={() => handleSelectAvatarTenorGif()}
          onClose={closeAvatarTenorModal}
        />
      )}
      {isEditingModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsEditingModalOpen(false);
          }}
        >
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-red-600/20 text-red-400 flex items-center justify-center">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">Editar Dados da Sessão</h3>
                  <p className="text-[11px] text-zinc-400">Altere o nome e ícone da party ou seu apelido</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingModalOpen(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmEditModal}>
              {/* Seção 1: Dados da Party */}
              <div className="mb-4 pb-4 border-b border-zinc-800/80">
                <label className="block text-xs font-semibold text-zinc-300 mb-2">
                  Ícone e Nome da Party
                </label>
                <div className="flex items-center gap-2.5 mb-2.5">
                  <div className="relative shrink-0">
                    {editingRoomIconInput ? (
                      <img
                        src={editingRoomIconInput}
                        alt="Ícone da Party"
                        className="w-11 h-11 rounded-2xl bg-zinc-800 object-cover border border-red-500/40 shadow-md"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center">
                        <PartyTogetherLogo className="w-8 h-8" iconSize="w-4 h-4" />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingRoomIconInput(getRandomCuteAvatar('party_room_' + Math.random().toString(36).substring(2, 10)))}
                      className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition cursor-pointer"
                      title="Gerar outro ícone fofo"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editRoomIconFileInputRef.current?.click()}
                      className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition cursor-pointer"
                      title="Carregar imagem local do computador"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                    </button>
                    {editingRoomIconInput && (
                      <button
                        type="button"
                        onClick={() => setEditingRoomIconInput('')}
                        className="p-2 rounded-xl bg-zinc-800/70 hover:bg-zinc-700 text-zinc-400 hover:text-red-400 transition cursor-pointer"
                        title="Remover ícone personalizado"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <input
                      ref={editRoomIconFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleRoomIconFileChange(e, setEditingRoomIconInput)}
                      className="hidden"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={editingRoomNameInput}
                  onChange={(e) => setEditingRoomNameInput(e.target.value)}
                  maxLength={50}
                  placeholder="Nome da party..."
                  autoFocus={editingModalFocus === 'room'}
                  className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-700/80 rounded-xl text-sm text-white focus:outline-none focus:border-red-500 placeholder-zinc-500"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PARTY_THEME_SUGGESTIONS.map((themeItem) => (
                    <button
                      key={themeItem.name}
                      type="button"
                      onClick={() => {
                        setEditingRoomNameInput(themeItem.name);
                        setEditingRoomDescriptionInput(themeItem.description);
                      }}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-medium transition cursor-pointer border ${
                        editingRoomNameInput === themeItem.name
                          ? 'bg-red-600/25 text-red-300 border-red-500/60'
                          : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-400 border-zinc-800'
                      }`}
                    >
                      {themeItem.name}
                    </button>
                  ))}
                </div>
                <div className="mt-2.5">
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1 flex items-center justify-between">
                    <span>Descrição da Festa (opcional)</span>
                    <span className="text-[10px] text-zinc-500 font-mono">{editingRoomDescriptionInput.length}/140</span>
                  </label>
                  <input
                    type="text"
                    value={editingRoomDescriptionInput}
                    onChange={(e) => setEditingRoomDescriptionInput(e.target.value)}
                    maxLength={140}
                    placeholder="Sugestão de tema do dia (todos são livres para escolher!)"
                    className="w-full px-3 py-1.5 bg-zinc-950 border border-zinc-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-red-500 placeholder-zinc-500"
                  />
                </div>
              </div>

              {/* Seção 2: Foto / GIF e Apelido do Usuário */}
              <div className="mb-3">
                <label className="block text-xs font-semibold text-zinc-300 mb-2">
                  Sua Foto ou GIF de Perfil
                </label>
                <div className="flex items-center gap-2.5 mb-2.5">
                  <div className="relative shrink-0">
                    <img
                      src={editingAvatarInput || userAvatar}
                      alt="Seu Avatar"
                      className="w-11 h-11 rounded-full bg-zinc-800 object-cover border-2 border-red-500/50 shadow-md"
                    />
                    {isGifAvatar(editingAvatarInput || userAvatar) && (
                      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1 py-0.2 rounded bg-red-600 text-[8px] font-extrabold uppercase tracking-wider text-white shadow">
                        GIF
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAvatarInput(getRandomCuteAvatar('party_' + Math.random().toString(36).substring(2, 10)));
                        setEditingAvatarError('');
                      }}
                      className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition cursor-pointer"
                      title="Gerar outro avatar fofo"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editUserAvatarFileInputRef.current?.click()}
                      className="px-2.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
                      title="Carregar foto ou GIF animado do computador"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Foto / GIF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAvatarTenorModal('edit')}
                      className="px-2.5 py-2 rounded-xl bg-red-600/20 hover:bg-red-600/35 border border-red-500/40 text-red-300 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                      title="Escolher GIF animado do Tenor para foto de perfil"
                    >
                      <span>GIF Tenor</span>
                    </button>
                    <input
                      ref={editUserAvatarFileInputRef}
                      type="file"
                      accept="image/gif,image/*"
                      onChange={handleEditModalAvatarFileChange}
                      className="hidden"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-zinc-500 mb-2">
                  GIFs animados (até 180 KB) ficam em reprodução contínua para todos na party.
                </p>
                {editingAvatarError && (
                  <p className="text-[11px] text-red-400 mb-2">{editingAvatarError}</p>
                )}
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center justify-between">
                  <span>Seu Apelido</span>
                  <span className="text-[10px] text-zinc-500 font-mono">{editingNameInput.length}/32</span>
                </label>
                <input
                  type="text"
                  value={editingNameInput}
                  onChange={(e) => setEditingNameInput(e.target.value)}
                  maxLength={32}
                  placeholder="Seu apelido..."
                  autoFocus={editingModalFocus === 'name'}
                  className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-700/80 rounded-xl text-sm text-white focus:outline-none focus:border-red-500 placeholder-zinc-500"
                />
              </div>

              {/* Nomes anteriores do usuário (limitado aos 3 últimos) */}
              {(() => {
                const memberHistoryNames = (roomState?.members || []).find((m) => m.id === userId)?.namesHistory || [];
                const allPreviousNames = Array.from(
                  new Set([...previousNames, ...memberHistoryNames].filter((n) => n && n.trim() && n.trim() !== username.trim()))
                ).slice(0, 3);
                if (allPreviousNames.length === 0) return null;
                return (
                  <div className="mb-4">
                    <span className="text-[11px] text-zinc-400 font-medium block mb-1.5 flex items-center gap-1">
                      <RotateCcw className="w-3 h-3 text-red-400" /> Nomes recentes (máx. 3):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {allPreviousNames.map((name) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setEditingNameInput(name)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                            editingNameInput === name
                              ? 'bg-red-600/30 text-red-300 border border-red-500/50'
                              : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700/60'
                          }`}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setIsEditingModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={
                    (!editingNameInput.trim() && !editingRoomNameInput.trim()) ||
                    (editingNameInput.trim() === username &&
                      editingAvatarInput === userAvatar &&
                      editingRoomNameInput.trim() === (roomState?.roomName || '') &&
                      editingRoomDescriptionInput.trim() === (roomState?.roomDescription || '') &&
                      editingRoomIconInput === (roomState?.roomIcon || ''))
                  }
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:brightness-110 disabled:opacity-40 text-xs font-bold text-white shadow-md shadow-red-600/30 transition cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showNews && <NewsPanel onClose={closeNewsPanel} hasUnseenNews={hasUnseenNews} isAutoNotification={isAutoNewsOpen} />}
      {showInstallHelp && <InstallHelpPanel onClose={() => setShowInstallHelp(false)} />}
    </div>
  );
}
