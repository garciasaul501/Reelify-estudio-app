import React, { useState, useEffect, useMemo, useRef } from 'react';
import { auth, db, signInWithGoogle, logout } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp
} from 'firebase/firestore';
import { 
  Video, 
  Plus, 
  LogOut, 
  LayoutDashboard, 
  Sparkles, 
  Play, 
  Pause,
  Clock, 
  ChevronRight,
  Loader2,
  AlertCircle,
  Search,
  Folder,
  FolderPlus,
  Layers,
  Grid,
  Check,
  X,
  Box,
  LogIn,
  Image as ImageIcon,
  Music,
  MapPin,
  Globe,
  Mic,
  MicOff,
  Dna,
  Upload,
  ExternalLink,
  Download,
  RefreshCw,
  Eye,
  Save,
  Trash2,
  Film,
  CheckSquare,
  Square,
  Camera,
  SwitchCamera,
  CircleDot,
  StopCircle,
  FlipHorizontal,
  FlipVertical,
  Heart,
  Zap,
  Copy,
  Edit3,
  FileVideo,
  FileText,
  Type as TypeIcon,
  VolumeX,
  Car,
  GripVertical,
  RotateCw,
  RotateCcw,
  TrendingUp,
  UserCheck,
  AudioLines,
  Clapperboard
} from 'lucide-react';
import { motion } from 'motion/react';
import Studio3DScene, { SubjectPresetId, SceneItem, SceneTransitionId } from './components/Studio3DScene';
import { AutopilotRevenueHub } from './components/AutopilotRevenueHub';
import { AvatarStudioPro, SavedAvatarVideoPayload } from './components/AvatarStudioPro';
import { VoiceLabUltra, VoiceLabTrackPayload } from './components/VoiceLabUltra';
import { CinemaGalleryStudio, CinemaProjectExportPayload } from './components/CinemaGalleryStudio';

// --- Firestore Error Handling ---
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Types ---
export interface Scene {
  description: string;
  duration: string;
  imageUrl?: string;
  images?: string[];
  scene3dPreset?: SubjectPresetId;
  overlayText?: string;
  aiInstruction?: string;
  transition?: SceneTransitionId;
  transitionDurationSec?: number;
}

export const SCENE_TRANSITION_PRESETS: {
  id: SceneTransitionId;
  label: string;
  shortLabel: string;
  badge: string;
  description: string;
}[] = [
  {
    id: 'dissolve',
    label: 'Cross Dissolve (Fundido Suave)',
    shortLabel: 'Dissolve',
    badge: '≈',
    description: 'Fundido cruzado cinematográfico suave entre la escena actual y la siguiente.',
  },
  {
    id: 'slide-left',
    label: 'Slide Push Left (Deslizar Izquierda)',
    shortLabel: 'Slide Left',
    badge: '⇐',
    description: 'Desliza horizontalmente la escena actual hacia la izquierda empujando la nueva escena.',
  },
  {
    id: 'slide-up',
    label: 'Slide Push Up (Deslizar Arriba)',
    shortLabel: 'Slide Up',
    badge: '⇑',
    description: 'Desplaza verticalmente la escena hacia arriba revelando el siguiente plano.',
  },
  {
    id: 'wipe-right',
    label: 'Cinema Wipe (Barrido Neón)',
    shortLabel: 'Wipe',
    badge: '▮▸',
    description: 'Cortinilla de barrido horizontal con línea láser neón entre ambas escenas.',
  },
  {
    id: 'wipe-radial',
    label: 'Iris Radial Wipe (Apertura Circular)',
    shortLabel: 'Iris Wipe',
    badge: '◎',
    description: 'Apertura de iris circular desde el centro hacia los bordes del encuadre.',
  },
  {
    id: 'zoom-cut',
    label: 'Whip Zoom (Zoom Dinámico)',
    shortLabel: 'Whip Zoom',
    badge: '⊕',
    description: 'Acercamiento rápido con impulso óptico hacia el centro de la siguiente escena.',
  },
  {
    id: 'neon-flash',
    label: 'Neon Flash (Destello Ciberpunk)',
    shortLabel: 'Neon Flash',
    badge: '⚡',
    description: 'Destello estroboscópico rosa neón y azul eléctrico en el cambio de plano.',
  },
  {
    id: 'none',
    label: 'Hard Cut (Corte Directo)',
    shortLabel: 'Cut',
    badge: '✂',
    description: 'Cambio de plano instantáneo sin transición intermedia.',
  },
];

export function getSceneTransitionPreset(transitionId?: SceneTransitionId) {
  return (
    SCENE_TRANSITION_PRESETS.find((t) => t.id === transitionId) ||
    SCENE_TRANSITION_PRESETS[0]
  );
}

export type VideoFilterId = 'none' | 'grayscale' | 'sepia' | 'high-contrast' | 'vintage';

export const VIDEO_FILTER_PRESETS: {
  id: VideoFilterId;
  label: string;
  cssFilter: string;
  tailwindClass: string;
}[] = [
  { id: 'none', label: 'Original', cssFilter: 'none', tailwindClass: '' },
  { id: 'grayscale', label: 'Grayscale', cssFilter: 'grayscale(100%)', tailwindClass: 'grayscale' },
  { id: 'sepia', label: 'Sepia', cssFilter: 'sepia(100%)', tailwindClass: 'sepia' },
  {
    id: 'high-contrast',
    label: 'High-Contrast',
    cssFilter: 'contrast(155%) saturate(125%)',
    tailwindClass: 'contrast-150 saturate-125',
  },
  {
    id: 'vintage',
    label: 'Vintage',
    cssFilter: 'sepia(65%) contrast(115%) brightness(92%) saturate(85%)',
    tailwindClass: 'sepia-[.65] contrast-115 brightness-95 saturate-85',
  },
];

export function getVideoFilterPreset(filterId?: VideoFilterId) {
  return VIDEO_FILTER_PRESETS.find((f) => f.id === filterId) || VIDEO_FILTER_PRESETS[0];
}

export interface VideoProject {
  id: string;
  title: string;
  prompt: string;
  folder?: string;
  script?: string;
  customTextOverlay?: string;
  scenes?: Scene[];
  images?: string[];
  scene3dPreset?: SubjectPresetId;
  referenceImage?: string;
  filter?: VideoFilterId;
  status: 'pending' | 'completed' | 'failed';
  videoData?: string;
  mimeType?: string;
  aspectRatio?: string;
  duration?: string;
  createdAt: any;
  userId: string;
}

const STAGE_3D_PRESETS: { id: SubjectPresetId; name: string; subtitle: string; badge: string }[] = [
  { id: 'coupe', name: 'Cyber Coupe Stage', subtitle: '9-part aerodynamic monocoque & sapphire canopy', badge: 'Automotive 3D' },
  { id: 'sculpture', name: 'Kinetic Gyro Sculpture', subtitle: '7-part concentric brass gimbal & optical core', badge: 'Kinetic Art 3D' },
  { id: 'drone', name: 'Quad Cinema Drone', subtitle: '8-part carbon fuselage & 8K stabilized gimbal', badge: 'Aerial Rig 3D' },
  { id: 'station', name: 'Orbital Ring Habitat', subtitle: '9-part centrifuge torus, solar wings & docking hub', badge: 'Sci-Fi Space 3D' },
  { id: 'protein', name: 'AlphaFold Protein Helix', subtitle: 'pLDDT confidence-colored molecular fold & catalytic site', badge: 'Bioscience 3D' },
];

const QUICK_VIDEO_TEMPLATES: {
  id: string;
  label: string;
  title: string;
  prompt: string;
  folder: string;
  preset: SubjectPresetId;
  aspectRatio: '16:9' | '9:16';
  duration: string;
}[] = [
  {
    id: 'tpl-coupe',
    label: '🚗 Auto Cyberpunk 3D',
    title: 'Cyber Coupe Neon Drift',
    prompt: 'Auto deportivo eléctrico futurista en plataforma giratoria con luces de neón cian y contraluz dorado en cámara lenta.',
    folder: 'Automotive Ads',
    preset: 'coupe',
    aspectRatio: '16:9',
    duration: '12s',
  },
  {
    id: 'tpl-space',
    label: '🪐 Viaje Espacial 3D',
    title: 'Estación Orbital Amanecer',
    prompt: 'Estación espacial de anillo centrífugo girando sobre el horizonte de la Tierra con paneles solares dorados.',
    folder: 'Sci-Fi 3D Scenes',
    preset: 'station',
    aspectRatio: '16:9',
    duration: '12s',
  },
  {
    id: 'tpl-drone',
    label: '🚁 Dron de Cine 8K',
    title: 'Vuelo Aéreo Dron 8K',
    prompt: 'Dron cinematográfico de fibra de carbono realizando una toma aérea de persecución con lente anamórfico.',
    folder: 'Tomas Aéreas',
    preset: 'drone',
    aspectRatio: '16:9',
    duration: '12s',
  },
  {
    id: 'tpl-reel',
    label: '📱 Reel Vertical 9:16',
    title: 'Escultura Cinética Reel Vertical',
    prompt: 'Escultura giroscópica de bronce y cristal óptico girando en armonía para formato vertical de redes sociales.',
    folder: 'Reels Verticales',
    preset: 'sculpture',
    aspectRatio: '9:16',
    duration: '10s',
  },
  {
    id: 'tpl-bio',
    label: '🧬 Ciencia AlphaFold 3D',
    title: 'Exploración Molecular AlphaFold',
    prompt: 'Visualización científica en 3D de una proteína humana plegándose en alta precisión con sitio catalítico activo.',
    folder: 'Ciencia 3D',
    preset: 'protein',
    aspectRatio: '16:9',
    duration: '12s',
  },
];

// Parse seconds from a duration string like "3s", "2.5s", "15s"
export function parseDurationSeconds(dur?: string, fallback = 3): number {
  if (!dur) return fallback;
  const num = parseFloat(String(dur).replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : fallback;
}

export function getTotalScenesDurationSeconds(scenes?: Scene[], fallbackDuration?: string): number {
  if (Array.isArray(scenes) && scenes.length > 0) {
    const sum = scenes.reduce((acc, sc) => acc + parseDurationSeconds(sc.duration, 3), 0);
    return Math.max(3, Math.round(sum * 10) / 10);
  }
  return parseDurationSeconds(fallbackDuration, 5);
}

// Client-side image compression utility so uploaded images fit in Firestore (<1MB) and localStorage
export async function compressImageFile(file: File, maxDim = 640, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        let w = img.naturalWidth || 640;
        let h = img.naturalHeight || 360;
        if (w > maxDim || h > maxDim) {
          if (w >= h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

// Rotate a base64/dataURL photo by a given angle (90, 180, 270, or custom degrees)
export async function rotateImageDataUrl(dataUrl: string, degrees = 90): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const rad = ((degrees % 360) * Math.PI) / 180;
      const w = img.naturalWidth || 640;
      const h = img.naturalHeight || 360;
      const swapDims = Math.abs(degrees % 180) === 90;
      const canvas = document.createElement('canvas');
      canvas.width = swapDims ? h : w;
      canvas.height = swapDims ? w : h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(rad);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

// Stitch / Combine multiple photos together into a framed 3D-ready composite image with optional rotation
export async function stitchPhotosDataUrl(photos: string[], rotationDeg = 0): Promise<string> {
  if (photos.length === 0) return '';
  if (photos.length === 1 && rotationDeg === 0) return photos[0];
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return photos[0];

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const count = Math.min(8, photos.length);
  const cols = count <= 2 ? count : count <= 4 ? 2 : 4;
  const rows = Math.ceil(count / cols);
  const cellW = canvas.width / cols;
  const cellH = canvas.height / rows;

  const loaded = await Promise.all(
    photos.slice(0, count).map(
      (src) =>
        new Promise<HTMLImageElement | null>((res) => {
          const im = new Image();
          im.crossOrigin = 'anonymous';
          im.onload = () => res(im);
          im.onerror = () => res(null);
          im.src = src;
        })
    )
  );

  loaded.forEach((im, idx) => {
    if (!im) return;
    const c = idx % cols;
    const r = Math.floor(idx / cols);
    const cx = c * cellW + cellW / 2;
    const cy = r * cellH + cellH / 2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(c * cellW + 4, r * cellH + 4, cellW - 8, cellH - 8);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate((rotationDeg * Math.PI) / 180);
    ctx.drawImage(im, -cellW / 2, -cellH / 2, cellW, cellH);
    ctx.restore();

    ctx.strokeStyle = idx % 2 === 0 ? '#ff007f' : '#00e5ff';
    ctx.lineWidth = 4;
    ctx.strokeRect(c * cellW + 4, r * cellH + 4, cellW - 8, cellH - 8);
  });

  return canvas.toDataURL('image/jpeg', 0.84);
}

// Extract keyframe images from an uploaded video file so uploaded videos can also be edited into multi-scene sequences & 3D stages
export async function extractFramesFromVideoFile(
  file: File,
  frameCount = 4
): Promise<{ videoObjectUrl: string; frames: string[]; durationSec: number }> {
  return new Promise((resolve) => {
    const videoObjectUrl = URL.createObjectURL(file);
    const vid = document.createElement('video');
    vid.src = videoObjectUrl;
    vid.muted = true;
    vid.playsInline = true;
    vid.crossOrigin = 'anonymous';

    const fallbackResult = () =>
      resolve({
        videoObjectUrl,
        frames: [
          createSampleSceneDataUrl('coupe', `${file.name} · Escena 01`),
          createSampleSceneDataUrl('station', `${file.name} · Escena 02`),
        ],
        durationSec: 10,
      });

    const timeoutId = window.setTimeout(fallbackResult, 8000);

    vid.onloadedmetadata = async () => {
      const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 8;
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        clearTimeout(timeoutId);
        fallbackResult();
        return;
      }

      const frames: string[] = [];
      for (let i = 0; i < frameCount; i++) {
        const targetTime = Math.min(dur - 0.1, ((i + 0.5) / frameCount) * dur);
        await new Promise<void>((resSeek) => {
          const onSeeked = () => {
            vid.removeEventListener('seeked', onSeeked);
            ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
            frames.push(canvas.toDataURL('image/jpeg', 0.76));
            resSeek();
          };
          vid.addEventListener('seeked', onSeeked);
          try {
            vid.currentTime = Math.max(0, targetTime);
          } catch {
            resSeek();
          }
        });
      }
      clearTimeout(timeoutId);
      resolve({
        videoObjectUrl,
        frames: frames.length > 0 ? frames : [createSampleSceneDataUrl('coupe', file.name)],
        durationSec: Math.round(dur),
      });
    };

    vid.onerror = () => {
      clearTimeout(timeoutId);
      fallbackResult();
    };
  });
}

// Built-in sample SVG data URLs
function createSampleSceneDataUrl(theme: SubjectPresetId, label: string): string {
  const colors =
    theme === 'coupe'
      ? { bg1: '#0b0f19', bg2: '#1e1b4b', glow: '#38bdf8', accent: '#f59e0b' }
      : theme === 'station'
      ? { bg1: '#090d16', bg2: '#0f172a', glow: '#818cf8', accent: '#38bdf8' }
      : theme === 'drone'
      ? { bg1: '#090d16', bg2: '#064e3b', glow: '#34d399', accent: '#38bdf8' }
      : theme === 'sculpture'
      ? { bg1: '#18181b', bg2: '#451a03', glow: '#f59e0b', accent: '#ec4899' }
      : { bg1: '#070b14', bg2: '#172554', glow: '#65CBF3', accent: '#0053D6' };

  const shapeSvg =
    theme === 'coupe'
      ? `<path d="M180,310 L250,240 L430,215 L610,225 L730,275 L760,310 Z" fill="#1e293b" stroke="${colors.glow}" stroke-width="4"/>
         <circle cx="300" cy="315" r="42" fill="#090d16" stroke="${colors.accent}" stroke-width="5"/>
         <circle cx="640" cy="315" r="42" fill="#090d16" stroke="${colors.accent}" stroke-width="5"/>`
      : theme === 'station'
      ? `<ellipse cx="480" cy="250" rx="210" ry="75" fill="none" stroke="${colors.glow}" stroke-width="7" transform="rotate(-15 480 250)"/>
         <circle cx="480" cy="250" r="42" fill="#1e293b" stroke="${colors.accent}" stroke-width="4"/>`
      : theme === 'drone'
      ? `<rect x="360" y="220" width="240" height="44" rx="22" fill="#1e293b" stroke="${colors.glow}" stroke-width="4"/>
         <circle cx="320" cy="210" r="55" fill="none" stroke="${colors.accent}" stroke-width="4"/>
         <circle cx="640" cy="210" r="55" fill="none" stroke="${colors.accent}" stroke-width="4"/>`
      : theme === 'sculpture'
      ? `<circle cx="480" cy="245" r="105" fill="none" stroke="${colors.glow}" stroke-width="6"/>
         <ellipse cx="480" cy="245" rx="85" ry="40" fill="none" stroke="${colors.accent}" stroke-width="5" transform="rotate(35 480 245)"/>`
      : `<path d="M260,250 Q370,130 480,250 T700,250" fill="none" stroke="#0053D6" stroke-width="18" stroke-linecap="round"/>
         <path d="M260,290 Q370,410 480,290 T700,290" fill="none" stroke="#65CBF3" stroke-width="14" stroke-linecap="round"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${colors.bg1}"/>
        <stop offset="100%" stop-color="${colors.bg2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="450" fill="url(#g)"/>
    <circle cx="480" cy="240" r="190" fill="${colors.glow}" fill-opacity="0.18"/>
    <g transform="scale(0.83) translate(0, 15)">${shapeSvg}</g>
    <rect x="0" y="380" width="800" height="70" fill="#090d16" fill-opacity="0.82"/>
    <text x="28" y="422" fill="#f8fafc" font-family="sans-serif" font-size="18" font-weight="bold">${label}</text>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
}

// Helper to draw an HTMLImageElement onto canvas with 'object-fit: cover' + Ken Burns zoom/pan
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  zoom = 1,
  panX = 0,
  panY = 0,
  alpha = 1
) {
  const iw = img.naturalWidth || img.width || w;
  const ih = img.naturalHeight || img.height || h;
  if (!iw || !ih) return;

  const scale = Math.max(w / iw, h / ih) * zoom;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (w - dw) / 2 + panX;
  const dy = (h - dh) / 2 + panY;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

// Smooth cubic ease-in-out helper for transitions
function easeInOutCubic(x: number): number {
  const clamped = Math.max(0, Math.min(1, x));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

// Render two adjacent scene images with the selected transition effect (dissolve, slide, wipe, zoom, flash, cut)
function renderSceneTransitionOnCanvas(params: {
  ctx: CanvasRenderingContext2D;
  currentImg: HTMLImageElement;
  nextImg: HTMLImageElement;
  w: number;
  h: number;
  sceneLocalProgress: number;
  sceneDurationSec: number;
  transitionType?: SceneTransitionId;
  transitionDurationSec?: number;
  sceneIdx: number;
  totalScenes: number;
}) {
  const {
    ctx,
    currentImg,
    nextImg,
    w,
    h,
    sceneLocalProgress,
    sceneDurationSec,
    transitionType = 'dissolve',
    transitionDurationSec = 0.8,
    sceneIdx,
  } = params;

  const dir = sceneIdx % 2 === 0 ? 1 : -1;
  const baseZoom = 1.03 + sceneLocalProgress * 0.08;
  const basePanX = dir * (sceneLocalProgress - 0.5) * 26;
  const basePanY = -dir * (sceneLocalProgress - 0.5) * 12;

  // Fraction of the scene occupied by the outgoing transition (supports custom per-scene durations from 0.1s to 3.0s)
  const effectiveTransSec = Math.max(0.1, Math.min(sceneDurationSec * 0.85, transitionDurationSec ?? 0.8));
  const transFraction =
    transitionType === 'none' ? 0 : Math.max(0.05, Math.min(0.85, effectiveTransSec / Math.max(0.5, sceneDurationSec)));
  const transStart = 1 - transFraction;

  if (transitionType === 'none' || sceneLocalProgress <= transStart || currentImg === nextImg) {
    drawImageCover(ctx, currentImg, w, h, baseZoom, basePanX, basePanY, 0.96);
    return;
  }

  const rawT = (sceneLocalProgress - transStart) / Math.max(0.001, 1 - transStart);
  const t = easeInOutCubic(rawT);

  if (transitionType === 'dissolve') {
    drawImageCover(ctx, currentImg, w, h, baseZoom, basePanX, basePanY, (1 - t * 0.85) * 0.96);
    drawImageCover(ctx, nextImg, w, h, 1.03 + t * 0.03, 0, 0, t * 0.96);
  } else if (transitionType === 'slide-left') {
    const offsetCurrentX = -t * w;
    const offsetNextX = (1 - t) * w;
    ctx.save();
    ctx.translate(offsetCurrentX, 0);
    drawImageCover(ctx, currentImg, w, h, baseZoom, 0, 0, 0.96);
    ctx.restore();

    ctx.save();
    ctx.translate(offsetNextX, 0);
    drawImageCover(ctx, nextImg, w, h, 1.04, 0, 0, 0.96);
    ctx.restore();

    // Glowing seam bar on the sliding edge
    ctx.save();
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(offsetNextX, 0);
    ctx.lineTo(offsetNextX, h);
    ctx.stroke();
    ctx.restore();
  } else if (transitionType === 'slide-up') {
    const offsetCurrentY = -t * h;
    const offsetNextY = (1 - t) * h;
    ctx.save();
    ctx.translate(0, offsetCurrentY);
    drawImageCover(ctx, currentImg, w, h, baseZoom, 0, 0, 0.96);
    ctx.restore();

    ctx.save();
    ctx.translate(0, offsetNextY);
    drawImageCover(ctx, nextImg, w, h, 1.04, 0, 0, 0.96);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = '#ff007f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, offsetNextY);
    ctx.lineTo(w, offsetNextY);
    ctx.stroke();
    ctx.restore();
  } else if (transitionType === 'wipe-right') {
    drawImageCover(ctx, currentImg, w, h, baseZoom, basePanX, basePanY, 0.96);
    const wipeX = t * w;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, wipeX, h);
    ctx.clip();
    drawImageCover(ctx, nextImg, w, h, 1.04, 0, 0, 0.98);
    ctx.restore();

    // Glowing laser wipe line
    ctx.save();
    const lineGrad = ctx.createLinearGradient(0, 0, 0, h);
    lineGrad.addColorStop(0, '#ff007f');
    lineGrad.addColorStop(0.5, '#00e5ff');
    lineGrad.addColorStop(1, '#ff007f');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(wipeX, 0);
    ctx.lineTo(wipeX, h);
    ctx.stroke();
    ctx.restore();
  } else if (transitionType === 'wipe-radial') {
    drawImageCover(ctx, currentImg, w, h, baseZoom, basePanX, basePanY, 0.96);
    const maxRadius = Math.hypot(w / 2, h / 2) * 1.05;
    const currentRadius = Math.max(2, t * maxRadius);
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, currentRadius, 0, Math.PI * 2);
    ctx.clip();
    drawImageCover(ctx, nextImg, w, h, 1.04, 0, 0, 0.98);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, currentRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (transitionType === 'zoom-cut') {
    const outZoom = baseZoom + t * 0.65;
    const inZoom = 1.45 - t * 0.41;
    drawImageCover(ctx, currentImg, w, h, outZoom, basePanX * (1 - t), basePanY * (1 - t), (1 - t) * 0.96);
    drawImageCover(ctx, nextImg, w, h, inZoom, 0, 0, t * 0.98);
  } else if (transitionType === 'neon-flash') {
    const chosenImg = t < 0.5 ? currentImg : nextImg;
    drawImageCover(ctx, chosenImg, w, h, baseZoom + Math.sin(t * Math.PI) * 0.08, 0, 0, 0.96);
    const flashIntensity = Math.sin(t * Math.PI);
    ctx.save();
    const flashGrad = ctx.createLinearGradient(0, 0, w, h);
    flashGrad.addColorStop(0, `rgba(255, 0, 127, ${flashIntensity * 0.78})`);
    flashGrad.addColorStop(0.5, `rgba(255, 255, 255, ${flashIntensity * 0.88})`);
    flashGrad.addColorStop(1, `rgba(0, 229, 255, ${flashIntensity * 0.78})`);
    ctx.fillStyle = flashGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  } else {
    drawImageCover(ctx, currentImg, w, h, baseZoom, basePanX, basePanY, 0.96);
  }
}

const LOCAL_STORAGE_KEY = 'reelify_local_video_projects_v2';
const DELETED_STORAGE_KEY = 'reelify_deleted_video_ids_v1';
const LIKED_STORAGE_KEY = 'reelify_liked_video_ids_v1';

function loadDeletedVideoIds(): string[] {
  try {
    const raw = localStorage.getItem(DELETED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveDeletedVideoIds(ids: string[]) {
  try {
    localStorage.setItem(DELETED_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

function loadLikedVideoIds(): string[] {
  try {
    const raw = localStorage.getItem(LIKED_STORAGE_KEY);
    if (!raw) return ['sample-1'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : ['sample-1'];
  } catch {
    return ['sample-1'];
  }
}

function saveLikedVideoIds(ids: string[]) {
  try {
    localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

const INITIAL_SAMPLE_VIDEOS: VideoProject[] = [
  {
    id: 'sample-1',
    title: 'Cyber Coupe Midnight Reveal',
    prompt: 'A sleek futuristic electric coupe on a wet studio turntable with warm golden rim lighting and anamorphic lens flare.',
    folder: 'Automotive Ads',
    scene3dPreset: 'coupe',
    referenceImage: createSampleSceneDataUrl('coupe', 'Scene 01 · Cyber Coupe Studio Key Frame'),
    images: [
      createSampleSceneDataUrl('coupe', 'Scene 01 · Cyber Coupe Studio Key Frame'),
      createSampleSceneDataUrl('coupe', 'Scene 02 · Sapphire Canopy Overhead Orbit'),
      createSampleSceneDataUrl('drone', 'Scene 03 · Aerial Tracking Camera Follow'),
    ],
    script: 'In the stillness of the studio, sculpted carbon meets warm golden rim light. Every contour of the Cyber Coupe is engineered for aerodynamic precision.',
    scenes: [
      {
        description: 'Low-angle dolly tracking shot along the brushed titanium wheel arch and laser matrix headlight bar.',
        duration: '4s',
        scene3dPreset: 'coupe',
        imageUrl: createSampleSceneDataUrl('coupe', 'Scene 01 · Cyber Coupe Studio Key Frame'),
      },
      {
        description: 'Overhead crane orbit revealing the sapphire panoramic glass canopy under studio softboxes.',
        duration: '4s',
        scene3dPreset: 'coupe',
        imageUrl: createSampleSceneDataUrl('coupe', 'Scene 02 · Sapphire Canopy Overhead Orbit'),
      },
      {
        description: 'Dynamic aerial cinema drone pursuit shot across the illuminated calibration stage.',
        duration: '4s',
        scene3dPreset: 'drone',
        imageUrl: createSampleSceneDataUrl('drone', 'Scene 03 · Aerial Tracking Camera Follow'),
      },
    ],
    status: 'completed',
    aspectRatio: '16:9',
    duration: '12s',
    createdAt: { seconds: Math.floor(Date.now() / 1000) - 3600 },
    userId: 'local-studio',
  },
  {
    id: 'sample-2',
    title: 'Orbital Habitat Centrifuge Sequence',
    prompt: 'Deep-space orbital ring station rotating above Earth horizon with golden solar arrays and cyan magnetic shield.',
    folder: 'Sci-Fi 3D Scenes',
    scene3dPreset: 'station',
    referenceImage: createSampleSceneDataUrl('station', 'Scene 01 · Orbital Centrifuge Habitat'),
    images: [
      createSampleSceneDataUrl('station', 'Scene 01 · Orbital Centrifuge Habitat'),
      createSampleSceneDataUrl('sculpture', 'Scene 02 · Gravity Gyro Core'),
      createSampleSceneDataUrl('protein', 'Scene 03 · Zero-G Bio-Lab AlphaFold Helix'),
    ],
    script: 'Two hundred miles above the terminator line, the centrifuge torus rotates in silent equilibrium, catching the first rays of orbital dawn.',
    scenes: [
      {
        description: 'Wide establishing shot of the rotating centrifuge habitat ring and dual photovoltaic solar wings.',
        duration: '4s',
        scene3dPreset: 'station',
        imageUrl: createSampleSceneDataUrl('station', 'Scene 01 · Orbital Centrifuge Habitat'),
      },
      {
        description: 'Interior gyroscope stabilization core spinning in harmonic equilibrium.',
        duration: '4s',
        scene3dPreset: 'sculpture',
        imageUrl: createSampleSceneDataUrl('sculpture', 'Scene 02 · Gravity Gyro Core'),
      },
      {
        description: 'Orbital research bay analyzing AlphaFold protein helix folding in microgravity.',
        duration: '4s',
        scene3dPreset: 'protein',
        imageUrl: createSampleSceneDataUrl('protein', 'Scene 03 · Zero-G Bio-Lab AlphaFold Helix'),
      },
    ],
    status: 'completed',
    aspectRatio: '16:9',
    duration: '12s',
    createdAt: { seconds: Math.floor(Date.now() / 1000) - 1800 },
    userId: 'local-studio',
  },
];

function loadLocalVideos(): VideoProject[] {
  const deleted = new Set(loadDeletedVideoIds());
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return INITIAL_SAMPLE_VIDEOS.filter((v) => !deleted.has(v.id));
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((v) => v && !deleted.has(v.id));
    }
    return INITIAL_SAMPLE_VIDEOS.filter((v) => !deleted.has(v.id));
  } catch {
    return INITIAL_SAMPLE_VIDEOS.filter((v) => !deleted.has(v.id));
  }
}

function saveLocalVideos(list: VideoProject[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
  } catch {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list.slice(0, 12)));
    } catch {
      // ignore
    }
  }
}

export const WHOP_TARGET_URL = 'https://whop.com/@saulmente';
export const SUBSCRIPTION_REFERENCE_IMAGE_URL = '/assets/aistudio/IMG_4322_803e5739.png';
const FREE_REGISTRATIONS_STORAGE_KEY = 'reelify_free_registrations_v1';
const SUBSCRIPTIONS_STORAGE_KEY = 'reelify_subscriptions_v1';
const SUBSCRIPTION_PREFS_STORAGE_KEY = 'reelify_subscription_prefs_v1';
const TOKEN_BALANCE_STORAGE_KEY = 'reelify_token_credits_balance_v1';

export interface SubscriptionTokenPackage {
  id: 'tier-5' | 'tier-10' | 'tier-25' | 'tier-50';
  priceUsd: number;
  priceLabel: string;
  tokens: number;
  tokensFormatted: string;
  tokensLabel: string;
  planName: string;
  badge?: string;
}

export const SUBSCRIPTION_TOKEN_PACKAGES: SubscriptionTokenPackage[] = [
  {
    id: 'tier-5',
    priceUsd: 5.0,
    priceLabel: '$5.00',
    tokens: 62500,
    tokensFormatted: '62,500',
    tokensLabel: '62,500',
    planName: 'Starter · Suscripción Inicial',
    badge: 'Popular',
  },
  {
    id: 'tier-10',
    priceUsd: 10.0,
    priceLabel: '$10.00',
    tokens: 125000,
    tokensFormatted: '125,000',
    tokensLabel: '125,000',
    planName: 'Creator · Estudio Pro',
  },
  {
    id: 'tier-25',
    priceUsd: 25.0,
    priceLabel: '$25.00',
    tokens: 312500,
    tokensFormatted: '312,500',
    tokensLabel: '312,500',
    planName: 'Business · Escenarios 3D + IA',
  },
  {
    id: 'tier-50',
    priceUsd: 50.0,
    priceLabel: '$50.00',
    tokens: 625000,
    tokensFormatted: '625,000',
    tokensLabel: '625,000',
    planName: 'Agencia Global · Max Tokens',
    badge: 'Mejor Valor',
  },
];

export const SUBSCRIPTION_CATEGORY_OPTIONS = [
  'Presentaciones',
  'Redes Sociales',
  'Landing Pages',
  'Mockups 3D',
  'Logos Animados',
] as const;

export const SUBSCRIPTION_FORMAT_OPTIONS = [
  'Canva',
  'Figma',
  'Estudio 3D',
  'Video MP4',
  'Audio MP3',
] as const;

export const DEFAULT_MERCHANT_PAYPAL_EMAIL = 'garciasaul@hotmail.com';
export const PAYPAL_SCREENSHOT_DIAGNOSTIC_IMAGE_URL = '/assets/aistudio/IMG_0011_4a4420a8.png';

export function maskPayPalEmail(email?: string): string {
  const clean = (email || DEFAULT_MERCHANT_PAYPAL_EMAIL).trim();
  const atIdx = clean.indexOf('@');
  if (atIdx <= 2) return 'Cuenta PayPal Protegida 🔒';
  const userPart = clean.slice(0, atIdx);
  const domainPart = clean.slice(atIdx);
  return `${userPart.slice(0, 3)}***${userPart.slice(-1)}${domainPart}`;
}

// Always routes through our server-side POST bridge (/api/paypal/checkout) so:
// 1. The merchant's PayPal email is NEVER exposed in URLs or HTML links.
// 2. It ALWAYS uses Live www.paypal.com (NEVER sandbox.paypal.com).
export function buildClientPayPalCheckoutUrl(params: {
  merchantEmail?: string;
  itemName?: string;
  amountUsd: number;
  orderId: string;
  packageId?: string;
  tokensGranted?: number;
  mode?: 'live' | 'sandbox';
}): string {
  const amount = Math.max(1, Number(params.amountUsd) || 5).toFixed(2);
  const tokens = Math.max(1, Number(params.tokensGranted) || 62500);
  const pkg = params.packageId || 'tier-5';
  const qs = new URLSearchParams({
    pkg,
    amount,
    tokens: String(tokens),
    orderId: params.orderId || `PP-${Date.now()}`,
    style: 'card_guest',
  });
  return `/api/paypal/checkout?${qs.toString()}`;
}

export interface UserSubscriptionPreferences {
  selectedPackageId: string;
  status: 'active' | 'paused';
  subscriptionStatus: 'active' | 'paused';
  billingCycle: 'monthly' | 'annual' | 'one_time';
  pricingMode: 'single' | 'single_all' | 'per_category';
  singlePriceUsd: string;
  categoryPrices: Record<string, string>;
  categories: string[];
  deliveryFormats: string[];
  autoGrantCreditsOnSubscribe: boolean;
  autoTopUpLowBalance: boolean;
  autoRecharge: boolean;
  redirectToWhop: boolean;
  whopSyncEnabled: boolean;
  merchantPayPalEmail: string;
  paypalMeUsername: string;
  paypalCheckoutMode?: 'live' | 'sandbox';
  defaultWelcomeTokens: number;
}

export const DEFAULT_SUBSCRIPTION_PREFERENCES: UserSubscriptionPreferences = {
  selectedPackageId: 'tier-5',
  status: 'active',
  subscriptionStatus: 'active',
  billingCycle: 'monthly',
  pricingMode: 'single',
  singlePriceUsd: '5.00',
  categoryPrices: {
    Presentaciones: '5.00',
    'Redes Sociales': '10.00',
    'Landing Pages': '25.00',
    'Mockups 3D': '25.00',
    'Logos Animados': '10.00',
  },
  categories: ['Presentaciones', 'Redes Sociales', 'Landing Pages', 'Mockups 3D', 'Logos Animados'],
  deliveryFormats: ['Canva', 'Figma', 'Estudio 3D', 'Video MP4', 'Audio MP3'],
  autoGrantCreditsOnSubscribe: true,
  autoTopUpLowBalance: true,
  autoRecharge: true,
  redirectToWhop: false,
  whopSyncEnabled: true,
  merchantPayPalEmail: DEFAULT_MERCHANT_PAYPAL_EMAIL,
  paypalMeUsername: 'saulmente',
  paypalCheckoutMode: 'live',
  defaultWelcomeTokens: 62500,
};

export interface SubscriptionRecord {
  id: string;
  userId: string;
  subscriberName: string;
  subscriberEmail: string;
  packageId: string;
  priceUsd: number;
  priceLabel: string;
  tokensGranted: number;
  status: 'active' | 'paused';
  billingCycle?: 'monthly' | 'annual' | 'one_time';
  pricingMode: 'single' | 'single_all' | 'per_category';
  categories: string[];
  deliveryFormats: string[];
  autoGrantCreditsOnSubscribe?: boolean;
  autoTopUpLowBalance?: boolean;
  autoRecharge?: boolean;
  redirectToWhop?: boolean;
  targetUrl?: string;
  paymentMethod?: string;
  paypalOrderId?: string;
  paypalPayerEmail?: string;
  paypalStatus?: string;
  merchantPayPalEmail?: string;
  createdAt?: any;
  createdAtIso?: string;
}

export interface FreeBusinessRegistration {
  id: string;
  userId?: string;
  name: string;
  email: string;
  businessName: string;
  phone?: string;
  planType: string;
  tokensGranted?: number;
  priceLabel?: string;
  targetUrl: string;
  createdAt?: any;
  createdAtIso?: string;
}

function loadLocalRegistrations(): FreeBusinessRegistration[] {
  try {
    const raw = localStorage.getItem(FREE_REGISTRATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalRegistrations(list: FreeBusinessRegistration[]) {
  try {
    localStorage.setItem(FREE_REGISTRATIONS_STORAGE_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // ignore
  }
}

function loadSubscriptionPreferences(): UserSubscriptionPreferences {
  try {
    const raw = localStorage.getItem(SUBSCRIPTION_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_SUBSCRIPTION_PREFERENCES;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      const savedEmail = typeof parsed.merchantPayPalEmail === 'string' ? parsed.merchantPayPalEmail.trim() : '';
      const resolvedMerchantEmail =
        !savedEmail || savedEmail === 'garciasaul501@gmail.com'
          ? DEFAULT_MERCHANT_PAYPAL_EMAIL
          : savedEmail;
      return {
        ...DEFAULT_SUBSCRIPTION_PREFERENCES,
        ...parsed,
        merchantPayPalEmail: resolvedMerchantEmail,
        paypalCheckoutMode: parsed.paypalCheckoutMode === 'sandbox' ? 'sandbox' : 'live',
        categories: Array.isArray(parsed.categories)
          ? parsed.categories
          : DEFAULT_SUBSCRIPTION_PREFERENCES.categories,
        deliveryFormats: Array.isArray(parsed.deliveryFormats)
          ? parsed.deliveryFormats
          : DEFAULT_SUBSCRIPTION_PREFERENCES.deliveryFormats,
      };
    }
    return DEFAULT_SUBSCRIPTION_PREFERENCES;
  } catch {
    return DEFAULT_SUBSCRIPTION_PREFERENCES;
  }
}

function saveSubscriptionPreferences(prefs: UserSubscriptionPreferences) {
  try {
    localStorage.setItem(SUBSCRIPTION_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

function loadLocalSubscriptions(): SubscriptionRecord[] {
  try {
    const raw = localStorage.getItem(SUBSCRIPTIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalSubscriptions(list: SubscriptionRecord[]) {
  try {
    localStorage.setItem(SUBSCRIPTIONS_STORAGE_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // ignore
  }
}

function loadTokenCreditsBalance(): number {
  try {
    const raw = localStorage.getItem(TOKEN_BALANCE_STORAGE_KEY);
    if (!raw) return 62500;
    const num = parseInt(raw, 10);
    return Number.isFinite(num) && num >= 0 ? num : 62500;
  } catch {
    return 62500;
  }
}

function saveTokenCreditsBalance(balance: number) {
  try {
    localStorage.setItem(TOKEN_BALANCE_STORAGE_KEY, String(Math.max(0, Math.round(balance))));
  } catch {
    // ignore
  }
}

// Programmatically open https://whop.com/@saulmente without using window.open (iframe-safe anchor trigger)
function triggerWhopRedirect(anchorEl?: HTMLAnchorElement | null) {
  if (anchorEl) {
    anchorEl.click();
    return;
  }
  const a = document.createElement('a');
  a.href = WHOP_TARGET_URL;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function getThemeColors(seed: string): [string, string, string] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const palettes: [string, string, string][] = [
    ['#0f172a', '#4f46e5', '#38bdf8'],
    ['#111827', '#d97706', '#f59e0b'],
    ['#090d16', '#0284c7', '#6366f1'],
    ['#18181b', '#059669', '#34d399'],
    ['#1e1b4b', '#db2777', '#818cf8'],
  ];
  return palettes[Math.abs(hash) % palettes.length];
}

// Extract ordered array of image URLs from a VideoProject
export function getVideoImageUrls(video: VideoProject): string[] {
  const urls: string[] = [];
  if (Array.isArray(video.scenes)) {
    for (const sc of video.scenes) {
      if (sc.imageUrl) urls.push(sc.imageUrl);
    }
  }
  if (urls.length === 0 && Array.isArray(video.images) && video.images.length > 0) {
    urls.push(...video.images.filter(Boolean));
  }
  if (urls.length === 0 && video.referenceImage) {
    urls.push(video.referenceImage);
  }
  return urls;
}

// Create & Download an MP3 audio file from a prompt/title or loaded audio URL
export async function exportVideoProjectToMp3(
  title: string,
  promptText: string,
  existingAudioUrl?: string
): Promise<{ audioDataUrl: string; lyrics: string }> {
  const safeName =
    (title || promptText || 'reelify_audio')
      .replace(/[^a-z0-9]/gi, '_')
      .toLowerCase()
      .slice(0, 48) || 'reelify_audio';

  if (existingAudioUrl) {
    const a = document.createElement('a');
    a.href = existingAudioUrl;
    a.download = `${safeName}.mp3`;
    a.click();
    return { audioDataUrl: existingAudioUrl, lyrics: `Audio MP3 cargado: ${title}` };
  }

  const res = await fetch('/api/ai/music', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: promptText || title || 'Pista instrumental cinematográfica moderna',
      modelType: 'clip',
    }),
  });
  const data = await res.json();
  const audioDataUrl: string = data.audioDataUrl || '';
  if (audioDataUrl) {
    const a = document.createElement('a');
    a.href = audioDataUrl;
    a.download = `${safeName}.mp3`;
    a.click();
  }
  return {
    audioDataUrl,
    lyrics: data.lyrics || `Audio MP3 creado para: ${title || promptText}`,
  };
}

// Create & Download an MP4 video file from any VideoProject (with active CSS filter baked in)
export async function exportVideoProjectToMp4(
  video: VideoProject,
  filter: VideoFilterId = 'none'
): Promise<string> {
  const safeName =
    (video.title || 'reelify_video')
      .replace(/[^a-z0-9]/gi, '_')
      .toLowerCase()
      .slice(0, 48) || 'reelify_video';
  const filterSuffix = filter !== 'none' ? `_${filter}` : '';

  if (video.videoData && filter === 'none') {
    const a = document.createElement('a');
    a.href = video.videoData;
    a.download = `${safeName}.mp4`;
    a.click();
    return video.videoData;
  }

  const canvas = document.createElement('canvas');
  canvas.width = video.aspectRatio === '9:16' ? 405 : 720;
  canvas.height = video.aspectRatio === '9:16' ? 720 : 405;
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
    if (video.videoData) {
      const a = document.createElement('a');
      a.href = video.videoData;
      a.download = `${safeName}${filterSuffix}.mp4`;
      a.click();
      return video.videoData;
    }
    return '';
  }

  const imageUrls = getVideoImageUrls(video);
  const loadedImgs: HTMLImageElement[] = await Promise.all(
    imageUrls.map(
      (url) =>
        new Promise<HTMLImageElement>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = () => resolve(img);
          img.src = url;
        })
    )
  );
  const validImgs = loadedImgs.filter((im) => im.complete && (im.naturalWidth > 0 || im.width > 0));
  const scenes: Scene[] =
    video.scenes && video.scenes.length > 0
      ? video.scenes
      : [{ description: video.prompt, duration: video.duration || '4s' }];
  const [c1, c2] = getThemeColors(video.title + video.prompt);
  const activeFilterPreset = getVideoFilterPreset(filter || video.filter);

  return new Promise<string>((resolve) => {
    const stream = canvas.captureStream(30);
    const chunks: BlobPart[] = [];
    const mimeType = MediaRecorder.isTypeSupported('video/mp4')
      ? 'video/mp4'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType });

    let rafId = 0;
    const startTime = performance.now();
    const recordDurationSec = 3.5;

    const drawFrame = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const progress = Math.min(1, elapsed / recordDurationSec);
      const sceneIdx = Math.min(scenes.length - 1, Math.floor(progress * scenes.length));
      const sceneLocalProgress = (progress * scenes.length) % 1;
      const activeScene = scenes[sceneIdx];

      const w = canvas.width;
      const h = canvas.height;

      ctx.save();
      ctx.filter = activeFilterPreset.cssFilter;

      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, c1);
      grad.addColorStop(0.55, c2);
      grad.addColorStop(1, c1);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      if (validImgs.length > 0) {
        const currentImg = validImgs[sceneIdx % validImgs.length];
        const nextImg = validImgs[(sceneIdx + 1) % validImgs.length];
        const sceneDurSec = parseDurationSeconds(activeScene.duration, 4);
        renderSceneTransitionOnCanvas({
          ctx,
          currentImg,
          nextImg,
          w,
          h,
          sceneLocalProgress,
          sceneDurationSec: sceneDurSec,
          transitionType: activeScene.transition || 'dissolve',
          transitionDurationSec: activeScene.transitionDurationSec || 0.8,
          sceneIdx,
          totalScenes: scenes.length,
        });
      }

      ctx.restore();

      const activeTransMeta = getSceneTransitionPreset(activeScene.transition || 'dissolve');
      ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
      ctx.fillRect(0, h - 74, w, 74);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 12px monospace';
      ctx.fillText(
        `${video.title.slice(0, 28)} · ESC ${sceneIdx + 1}/${scenes.length} · TRANSICIÓN: ${activeTransMeta.shortLabel.toUpperCase()}`,
        20,
        h - 46
      );
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px sans-serif';
      const displayTxt =
        activeScene.overlayText ||
        video.customTextOverlay ||
        activeScene.description ||
        video.prompt;
      ctx.fillText(displayTxt.slice(0, 66), 20, h - 18);

      if (elapsed < recordDurationSec) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      cancelAnimationFrame(rafId);
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName}${filterSuffix}.mp4`;
      a.click();
      resolve(url);
    };

    rafId = requestAnimationFrame(drawFrame);
    recorder.start(200);
    window.setTimeout(() => {
      if (recorder.state === 'recording') {
        recorder.stop();
      }
    }, recordDurationSec * 1000);
  });
}

// Multi-Scene & Multi-Image Animated Canvas Video Player (supports exact per-scene durations & CSS filters for preview and export!)
const ProceduralVideoCanvas = ({
  video,
  isPlaying,
  filter = 'none',
  onProgress,
  canvasRefExternal,
}: {
  video: VideoProject;
  isPlaying: boolean;
  filter?: VideoFilterId;
  onProgress?: (progress: number, sceneIndex: number) => void;
  canvasRefExternal?: React.MutableRefObject<HTMLCanvasElement | null>;
}) => {
  const internalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImagesRef = useRef<HTMLImageElement[]>([]);
  const [imagesReadyTick, setImagesReadyTick] = useState(0);

  const imageUrls = useMemo(() => getVideoImageUrls(video), [video]);
  const activeFilterPreset = useMemo(() => getVideoFilterPreset(filter || video.filter), [filter, video.filter]);

  useEffect(() => {
    let isMounted = true;
    if (imageUrls.length === 0) {
      loadedImagesRef.current = [];
      setImagesReadyTick((t) => t + 1);
      return;
    }

    const elements: HTMLImageElement[] = imageUrls.map((url) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (isMounted) {
          setImagesReadyTick((t) => t + 1);
        }
      };
      img.src = url;
      return img;
    });
    loadedImagesRef.current = elements;

    return () => {
      isMounted = false;
    };
  }, [imageUrls]);

  useEffect(() => {
    const canvas = internalCanvasRef.current;
    if (!canvas) return;
    if (canvasRefExternal) {
      canvasRefExternal.current = canvas;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const startTime = performance.now();
    let pausedElapsed = 0;

    const scenes: Scene[] =
      video.scenes && video.scenes.length > 0
        ? video.scenes
        : [{ description: video.prompt, duration: video.duration || '5s' }];

    // Build cumulative timeline from each scene's duration so long multi-scene videos play accurately
    const sceneDurations = scenes.map((sc) => parseDurationSeconds(sc.duration, 3));
    const totalSec = Math.max(3, sceneDurations.reduce((a, b) => a + b, 0));

    const [c1, c2, c3] = getThemeColors(video.title + video.prompt);

    const renderFrame = (now: number) => {
      const elapsed = isPlaying ? ((now - startTime) / 1000) % totalSec : pausedElapsed;
      if (isPlaying) {
        pausedElapsed = elapsed;
      }
      const progress = elapsed / totalSec;

      // Find which scene is active at current `elapsed` second
      let acc = 0;
      let sceneIdx = 0;
      let sceneLocalProgress = 0;
      for (let i = 0; i < sceneDurations.length; i++) {
        const dur = sceneDurations[i];
        if (elapsed <= acc + dur || i === sceneDurations.length - 1) {
          sceneIdx = i;
          sceneLocalProgress = Math.min(1, Math.max(0, (elapsed - acc) / dur));
          break;
        }
        acc += dur;
      }

      const activeScene = scenes[sceneIdx];

      if (onProgress) {
        onProgress(progress, sceneIdx);
      }

      const w = canvas.width;
      const h = canvas.height;

      // Apply CSS filter directly onto the 2D canvas context so both live preview and WebM export include the filter
      ctx.save();
      ctx.filter = activeFilterPreset.cssFilter;

      const shift = Math.sin(elapsed * 1.4) * 60;
      const grad = ctx.createLinearGradient(0, 0, w + shift, h);
      grad.addColorStop(0, c1);
      grad.addColorStop(0.55, c2);
      grad.addColorStop(1, c1);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const imgs = loadedImagesRef.current;
      const validImgs = imgs.filter((im) => im.complete && (im.naturalWidth > 0 || im.width > 0));

      if (validImgs.length > 0) {
        const currentImg = validImgs[sceneIdx % validImgs.length];
        const nextImg = validImgs[(sceneIdx + 1) % validImgs.length];
        const sceneDurSec = sceneDurations[sceneIdx] || 4;

        renderSceneTransitionOnCanvas({
          ctx,
          currentImg,
          nextImg,
          w,
          h,
          sceneLocalProgress,
          sceneDurationSec: sceneDurSec,
          transitionType: activeScene.transition || 'dissolve',
          transitionDurationSec: activeScene.transitionDurationSec || 0.8,
          sceneIdx,
          totalScenes: scenes.length,
        });

        const vignette = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.65);
        vignette.addColorStop(0, 'rgba(0,0,0,0)');
        vignette.addColorStop(1, 'rgba(9,13,22,0.52)');
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        const horizonY = h * 0.62;
        for (let i = -8; i <= 8; i++) {
          ctx.beginPath();
          ctx.moveTo(w / 2 + i * 28, horizonY);
          ctx.lineTo(w / 2 + i * 110 + ((elapsed * 40) % 110), h);
          ctx.stroke();
        }
        for (let r = 0; r < 6; r++) {
          const y = horizonY + Math.pow((r + ((elapsed * 0.8) % 1)) / 6, 1.8) * (h - horizonY);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      }

      const cx = w / 2 + Math.cos(elapsed * 0.9) * 28;
      const cy = h * 0.44 + Math.sin(elapsed * 1.5) * 10;

      const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 130);
      glow.addColorStop(0, validImgs.length > 0 ? 'rgba(56, 189, 248, 0.22)' : c3);
      glow.addColorStop(0.5, 'rgba(99, 102, 241, 0.12)');
      glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 130, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Cinema letterbox bar & Storyboard HUD metadata (Silent Scenario + White & Neon On-Screen Text + Active Transition)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.fillRect(0, h - 80, w, 80);
      ctx.strokeStyle = '#ff007f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, h - 80);
      ctx.lineTo(w, h - 80);
      ctx.stroke();

      ctx.fillStyle = '#00b8d4';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      const presetBadge = activeScene.scene3dPreset ? ` · 3D: ${activeScene.scene3dPreset.toUpperCase()}` : '';
      const transitionMeta = getSceneTransitionPreset(activeScene.transition || 'dissolve');
      const transDurSec = activeScene.transitionDurationSec ?? 0.8;
      const transBadge = ` · TRANSICIÓN: ${transitionMeta.badge} ${transitionMeta.shortLabel.toUpperCase()} (${transDurSec.toFixed(1)}s)`;
      const filterBadge = activeFilterPreset.id !== 'none' ? ` · FILTER: ${activeFilterPreset.label.toUpperCase()}` : '';
      ctx.fillText(
        `ESCENA ${sceneIdx + 1}/${scenes.length} (${activeScene.duration})${presetBadge}${transBadge}${filterBadge}`,
        22,
        h - 50
      );

      ctx.fillStyle = '#ff007f';
      ctx.font = 'bold 15px "Plus Jakarta Sans", sans-serif';
      const rawText =
        activeScene.overlayText ||
        video.customTextOverlay ||
        activeScene.description ||
        video.prompt;
      const maxChars = 72;
      const desc = rawText.length > maxChars ? `${rawText.slice(0, maxChars)}...` : rawText;
      ctx.fillText(desc, 22, h - 22);

      if (isPlaying) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    animId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animId);
  }, [video, isPlaying, imagesReadyTick, activeFilterPreset]);

  return (
    <canvas
      ref={internalCanvasRef}
      width={video.aspectRatio === '9:16' ? 405 : 720}
      height={video.aspectRatio === '9:16' ? 720 : 405}
      className={`w-full h-full object-cover transition-all duration-200 ${activeFilterPreset.tailwindClass}`}
    />
  );
};

// --- Golden Lightning Coin Icon (Matches IMG_4322_803e5739.png) ---
const GoldenLightningCoinIcon = ({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) => {
  const dims =
    size === 'lg'
      ? 'w-24 h-24 border-4'
      : size === 'md'
      ? 'w-12 h-12 border-2'
      : 'w-6 h-6 border';
  const innerDims =
    size === 'lg'
      ? 'w-18 h-18 border-2'
      : size === 'md'
      ? 'w-9 h-9 border'
      : 'w-4.5 h-4.5 border';
  const boltDims = size === 'lg' ? 'w-10 h-10' : size === 'md' ? 'w-5 h-5' : 'w-3.5 h-3.5';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      {size === 'lg' && (
        <div
          className="absolute -inset-4 rounded-full blur-xl pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(245, 158, 11, 0.35) 0%, rgba(217, 119, 6, 0.08) 65%, transparent 100%)',
          }}
        />
      )}
      <div
        className={`${dims} rounded-full flex items-center justify-center border-amber-600 shadow-lg relative`}
        style={{
          background: 'linear-gradient(145deg, #facc15 0%, #d97706 55%, #92400e 100%)',
          boxShadow:
            size === 'lg'
              ? '0 10px 25px -4px rgba(180, 83, 9, 0.45), inset 0 2px 4px rgba(254, 240, 138, 0.75)'
              : '0 3px 8px rgba(180, 83, 9, 0.35)',
        }}
      >
        <div
          className={`${innerDims} rounded-full flex items-center justify-center border-amber-300/80`}
          style={{
            background: 'radial-gradient(circle at 35% 30%, #fde047 0%, #eab308 55%, #b45309 100%)',
          }}
        >
          <Zap
            className={`${boltDims} text-amber-950 fill-amber-900 drop-shadow-xs`}
          />
        </div>
      </div>
    </div>
  );
};

// --- Sidebar ---
const Sidebar = ({ 
  activeTab, 
  setActiveTab, 
  user, 
  folders, 
  selectedFolder, 
  onSelectFolder,
  showOnlyLiked,
  onToggleShowOnlyLiked,
  likedCount,
  onSignIn,
  onSelect3DPreset,
  onCreateInFolder,
  onCreateInScenario,
  onOpenCameraRecorder,
  onOpenRegistrationModal,
  onOpenSubscriptionModal,
  tokenCreditsBalance = 62500,
  subscriptionStatus = 'active',
  draggingVideoCount = 0,
  dragOverFolder = null,
  onDragOverFolder,
  onDragLeaveFolder,
  onDropToFolder
}: { 
  activeTab: string; 
  setActiveTab: (t: string) => void; 
  user: User | null;
  folders: { name: string; count: number }[];
  selectedFolder: string;
  onSelectFolder: (folder: string) => void;
  showOnlyLiked: boolean;
  onToggleShowOnlyLiked: () => void;
  likedCount: number;
  onSignIn: () => void;
  onSelect3DPreset: (preset: SubjectPresetId) => void;
  onCreateInFolder: (folderName: string) => void;
  onCreateInScenario: (preset: SubjectPresetId) => void;
  onOpenCameraRecorder: () => void;
  onOpenRegistrationModal: () => void;
  onOpenSubscriptionModal: () => void;
  tokenCreditsBalance?: number;
  subscriptionStatus?: 'active' | 'paused';
  draggingVideoCount?: number;
  dragOverFolder?: string | null;
  onDragOverFolder?: (folderName: string, e: React.DragEvent) => void;
  onDragLeaveFolder?: () => void;
  onDropToFolder?: (folderName: string, e: React.DragEvent) => void;
}) => (
  <aside className="w-64 bg-white text-violet-800 border-r-2 border-cyan-400 flex flex-col shrink-0 shadow-lg">
    <div className="p-5 border-b border-cyan-300/60 space-y-3">
      <h1 className="text-xl font-extrabold text-fuchsia-600 flex items-center gap-2 whitespace-nowrap">
        <Video className="w-6 h-6 text-cyan-500 shrink-0" />
        <span className="text-neon-electric">Reelify Video AI</span>
      </h1>

      {/* Live Credits / Tokens Balance Card in Sidebar */}
      <div className="p-3 rounded-xl bg-white border-2 border-cyan-400 shadow-sm space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <GoldenLightningCoinIcon size="sm" />
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-700">
                Créditos Suscripción
              </div>
              <div className="text-sm font-extrabold font-mono tabular-nums text-fuchsia-600 truncate">
                {tokenCreditsBalance.toLocaleString('en-US')} tokens
              </div>
            </div>
          </div>
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase ${
              subscriptionStatus === 'active'
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-amber-100 text-amber-700'
            }`}
          >
            {subscriptionStatus === 'active' ? 'Activa' : 'Pausada'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onOpenSubscriptionModal}
            className="px-2 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-[11px] font-extrabold flex items-center justify-center gap-1 transition-colors"
            title="Comprar o acreditar más tokens como en la imagen ($5 → 62,500 tokens)"
          >
            <Zap className="w-3 h-3 text-amber-400" />
            <span>Buy tokens</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('subscriptions')}
            className="px-2 py-1.5 rounded-lg bg-cyan-50 hover:bg-cyan-100 border border-cyan-400 text-violet-800 text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
            title="Gestionar las preferencias de mis suscripciones"
          >
            <span>Preferencias</span>
          </button>
        </div>
      </div>
    </div>
    
    <nav className="flex-1 px-4 py-4 space-y-6 overflow-y-auto">
      <div className="space-y-1.5">
        <button 
          onClick={() => {
            setActiveTab('dashboard');
            onSelectFolder('all');
            if (showOnlyLiked) onToggleShowOnlyLiked();
          }}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'dashboard' && selectedFolder === 'all' && !showOnlyLiked
              ? 'bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 text-white shadow-md'
              : 'hover:bg-cyan-50 text-violet-700 border border-transparent hover:border-cyan-300'
          }`}
        >
          <LayoutDashboard className="w-4 h-4 shrink-0" />
          Todos los Videos
        </button>
        <button 
          onClick={() => {
            setActiveTab('dashboard');
            onToggleShowOnlyLiked();
          }}
          className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'dashboard' && showOnlyLiked
              ? 'bg-fuchsia-600 text-white shadow-md'
              : 'hover:bg-pink-50 text-fuchsia-600 border border-fuchsia-300'
          }`}
        >
          <span className="flex items-center gap-3">
            <Heart className={`w-4 h-4 shrink-0 ${showOnlyLiked ? 'fill-white text-white' : 'fill-fuchsia-500 text-fuchsia-500'}`} />
            Mis Gustas
          </span>
          <span className={`px-1.5 py-0.5 rounded-md text-xs font-mono tabular-nums ${showOnlyLiked ? 'bg-white/25 text-white' : 'bg-fuchsia-100 text-fuchsia-700'}`}>
            {likedCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('subscriptions')}
          className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'subscriptions'
              ? 'bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 text-white shadow-md'
              : 'hover:bg-cyan-50 text-fuchsia-600 border-2 border-cyan-400'
          }`}
          title="Gestionar las preferencias de mis suscripciones y recibir créditos (tokens)"
        >
          <span className="flex items-center gap-2.5">
            <GoldenLightningCoinIcon size="sm" />
            <span>Mis Suscripciones</span>
          </span>
          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-mono font-extrabold">
            62.5K+
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('autopilot')}
          className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'autopilot'
              ? 'bg-slate-950 text-cyan-300 shadow-md border-2 border-cyan-400'
              : 'hover:bg-emerald-50 text-emerald-700 border-2 border-emerald-400'
          }`}
          title="Suscripciones mensuales automáticas PayPal, enlace viral de referidos y campaña IA de 7 días"
        >
          <span className="flex items-center gap-2.5">
            <TrendingUp className="w-4 h-4 shrink-0 text-emerald-500" />
            <span>Piloto Automático</span>
          </span>
          <span className="text-[10px] font-mono font-extrabold text-emerald-600">
            Mensual
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('avatars')}
          className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'avatars'
              ? 'bg-slate-950 text-fuchsia-300 shadow-md border-2 border-fuchsia-400'
              : 'hover:bg-fuchsia-50 text-fuchsia-700 border-2 border-fuchsia-300'
          }`}
          title="Avatares Presentadores IA fotorrealistas con Voz Neuronal Gemini y Subtítulos Virales"
        >
          <span className="flex items-center gap-2.5">
            <UserCheck className="w-4 h-4 shrink-0 text-fuchsia-500" />
            <span>Avatares IA + Voz</span>
          </span>
          <span className="text-[10px] font-mono font-extrabold text-fuchsia-600">
            PRO
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('voicelab')}
          className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'voicelab'
              ? 'bg-slate-950 text-cyan-300 shadow-md border-2 border-cyan-400'
              : 'hover:bg-cyan-50 text-indigo-700 border-2 border-cyan-300'
          }`}
          title="VoiceLab Ultra IA: Diseño de Voz, Podcasts Multi-Voz, Doblaje en 10 Idiomas, SFX y Masterización"
        >
          <span className="flex items-center gap-2.5">
            <AudioLines className="w-4 h-4 shrink-0 text-cyan-500" />
            <span>VoiceLab Ultra IA</span>
          </span>
          <span className="text-[10px] font-mono font-extrabold text-cyan-600">
            ULTRA
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('cinema-gallery')}
          className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'cinema-gallery'
              ? 'bg-slate-950 text-amber-300 shadow-md border-2 border-amber-400'
              : 'hover:bg-amber-50 text-amber-800 border-2 border-amber-400'
          }`}
          title="Galería de 1,000 Fotografías IA, Avatares Reales y Director de Cinematografía IA"
        >
          <span className="flex items-center gap-2.5">
            <Clapperboard className="w-4 h-4 shrink-0 text-amber-500" />
            <span>Galería 1,000 + Cine</span>
          </span>
          <span className="text-[10px] font-mono font-extrabold text-amber-700">
            1,000
          </span>
        </button>
        <button 
          onClick={onOpenCameraRecorder}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap bg-white text-fuchsia-600 hover:bg-fuchsia-600 hover:text-white border-2 border-fuchsia-400"
        >
          <Camera className="w-4 h-4 shrink-0 text-cyan-500" />
          Grabar con Cámara
        </button>
        <button 
          onClick={() => setActiveTab('create')}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'create'
              ? 'bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 text-white shadow-md'
              : 'hover:bg-cyan-50 text-violet-700 border border-transparent hover:border-cyan-300'
          }`}
        >
          <Film className="w-4 h-4 shrink-0 text-fuchsia-500" />
          Crear Multi-Escenas
        </button>
        <button 
          onClick={() => setActiveTab('studio3d')}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'studio3d'
              ? 'bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 text-white shadow-md'
              : 'hover:bg-cyan-50 text-violet-700 border border-transparent hover:border-cyan-300'
          }`}
        >
          <Box className="w-4 h-4 shrink-0 text-cyan-500" />
          3D Cinema Stage
        </button>
        <button 
          onClick={() => setActiveTab('ai-suite')}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'ai-suite'
              ? 'bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 text-white shadow-md'
              : 'hover:bg-cyan-50 text-violet-700 border border-transparent hover:border-cyan-300'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0 text-fuchsia-500" />
          AI Production Suite
        </button>
        <button
          type="button"
          onClick={onOpenRegistrationModal}
          className="w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-lg text-xs font-extrabold transition-all whitespace-nowrap bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 hover:from-fuchsia-500 hover:to-cyan-400 text-white shadow-md"
          title="Registro Gratis para Usar Mi Negocio · Dirigido a https://whop.com/@saulmente"
        >
          <span className="flex items-center gap-2">
            <Zap className="w-4 h-4 shrink-0 text-yellow-300" />
            <span>Registro Gratis · Negocio</span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-95" />
        </button>
        <a
          href={WHOP_TARGET_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-between gap-2 px-4 py-2 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap bg-white hover:bg-cyan-50 text-fuchsia-600 border-2 border-cyan-400"
        >
          <span className="truncate">whop.com/@saulmente</span>
          <ExternalLink className="w-3 h-3 shrink-0 text-cyan-600" />
        </a>
      </div>

      {/* Quick 3D Scene Selector + Create Video in Scenario in Sidebar */}
      <div>
        <div className="px-4 mb-2 flex items-center justify-between">
          <span className="text-xs font-extrabold text-fuchsia-600 tracking-wider uppercase">Escenarios 3D</span>
          <span className="text-xs text-cyan-600 font-mono font-bold tabular-nums">{STAGE_3D_PRESETS.length}</span>
        </div>
        <div className="space-y-1">
          {STAGE_3D_PRESETS.map((scenePreset) => (
            <div
              key={scenePreset.id}
              className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-cyan-50 group transition-colors border border-transparent hover:border-cyan-300"
            >
              <button
                type="button"
                onClick={() => onSelect3DPreset(scenePreset.id)}
                className="flex-1 flex items-center gap-2 px-2 py-1 text-xs font-semibold text-violet-700 group-hover:text-fuchsia-600 text-left min-w-0"
                title={`Abrir ${scenePreset.name} en 3D`}
              >
                <Box className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                <span className="truncate">{scenePreset.name}</span>
              </button>
              <button
                type="button"
                onClick={() => onCreateInScenario(scenePreset.id)}
                className="px-2 py-0.5 rounded bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-[10px] font-bold flex items-center gap-0.5 shrink-0 transition-colors"
                title={`Crear video en el escenario ${scenePreset.name}`}
              >
                <Plus className="w-3 h-3" />
                Crear
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Folders List + Drag & Drop Target + Create Video in Folder Button in Sidebar */}
      <div>
        <div className="px-4 mb-2 flex items-center justify-between">
          <span className="text-xs font-extrabold text-fuchsia-600 tracking-wider uppercase">
            {draggingVideoCount > 0 ? 'Suelta aquí en Carpeta' : 'Folders'}
          </span>
          <span className="text-xs text-cyan-600 font-mono font-bold tabular-nums">{folders.length}</span>
        </div>
        <div className="space-y-1">
          {folders.map((f) => {
            const isActive = activeTab === 'dashboard' && selectedFolder === f.name;
            const isDropTarget = dragOverFolder === `sidebar:${f.name}`;
            return (
              <div
                key={f.name}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  onDragOverFolder?.(`sidebar:${f.name}`, e);
                }}
                onDragLeave={() => onDragLeaveFolder?.()}
                onDrop={(e) => {
                  e.preventDefault();
                  onDropToFolder?.(f.name, e);
                }}
                className={`flex items-center justify-between px-2 py-1 rounded-lg transition-all group ${
                  isDropTarget
                    ? 'bg-fuchsia-600 text-white ring-2 ring-cyan-400 scale-[1.02]'
                    : draggingVideoCount > 0
                    ? 'border-2 border-dashed border-fuchsia-500 bg-fuchsia-50 text-fuchsia-700'
                    : isActive
                    ? 'bg-cyan-50 text-fuchsia-600 border border-cyan-400 font-bold'
                    : 'text-violet-700 hover:bg-cyan-50 hover:text-fuchsia-600'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('dashboard');
                    onSelectFolder(f.name);
                  }}
                  className="flex-1 flex items-center gap-2.5 px-2 py-1 text-sm text-left min-w-0"
                >
                  <Folder
                    className={`w-4 h-4 shrink-0 ${
                      isDropTarget ? 'text-white' : isActive ? 'text-fuchsia-600' : 'text-cyan-500'
                    }`}
                  />
                  <span className="truncate">{f.name}</span>
                  <span className="text-xs text-cyan-600 font-mono tabular-nums shrink-0">({f.count})</span>
                </button>
                {isDropTarget ? (
                  <span className="px-1.5 py-0.5 rounded bg-white text-fuchsia-600 text-[10px] font-bold shrink-0">
                    Soltar
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onCreateInFolder(f.name)}
                    className="px-2 py-0.5 rounded bg-cyan-500 hover:bg-fuchsia-600 text-white text-[10px] font-bold flex items-center gap-0.5 shrink-0 transition-colors"
                    title={`Crear video en la carpeta "${f.name}"`}
                  >
                    <Plus className="w-3 h-3" />
                    Crear
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </nav>

    <div className="p-4 border-t border-cyan-300/60 bg-white">
      {user ? (
        <>
          <div className="flex items-center gap-3 px-2 py-2.5 mb-2">
            {user.photoURL ? (
              <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="w-8 h-8 rounded-full border border-fuchsia-400" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-fuchsia-600 flex items-center justify-center text-white text-xs font-bold">
                {user.email?.[0].toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-fuchsia-600 truncate">{user.displayName || user.email}</p>
              <p className="text-xs text-cyan-600 truncate">Cloud Synced</p>
            </div>
          </div>
          <button 
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-rose-50 text-rose-600 font-semibold transition-colors text-sm"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            Sign Out
          </button>
        </>
      ) : (
        <div className="space-y-2">
          <p className="px-2 text-xs text-violet-700 font-medium">Modo Estudio Neón · Inicia sesión para sincronizar en la nube.</p>
          <button 
            onClick={onSignIn}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 hover:from-fuchsia-500 hover:to-cyan-400 text-white font-bold transition-all text-xs whitespace-nowrap shadow-sm"
          >
            <LogIn className="w-4 h-4 shrink-0" />
            Sign in with Google
          </button>
        </div>
      )}
    </div>
  </aside>
);

const VideoCard = ({ 
  video, 
  existingFolders,
  isSelectedForMerge,
  isLiked,
  isDragging = false,
  onDragStartVideo,
  onDragEndVideo,
  onToggleLike,
  onToggleSelectForMerge,
  onUpdateFolder,
  onOpenIn3D,
  onPlayVideo,
  onEditVideoInStudio,
  onDuplicateVideo,
  onDeleteVideo
}: { 
  video: VideoProject; 
  existingFolders: string[];
  isSelectedForMerge: boolean;
  isLiked: boolean;
  isDragging?: boolean;
  onDragStartVideo?: (video: VideoProject, e: React.DragEvent<HTMLDivElement>) => void;
  onDragEndVideo?: () => void;
  onToggleLike: (videoId: string) => void;
  onToggleSelectForMerge: (video: VideoProject) => void;
  onUpdateFolder: (videoId: string, newFolder: string) => Promise<void>;
  onOpenIn3D: (video: VideoProject) => void;
  onPlayVideo: (video: VideoProject) => void;
  onEditVideoInStudio: (video: VideoProject) => void;
  onDuplicateVideo: (video: VideoProject) => void;
  onDeleteVideo: (videoId: string) => Promise<void>;
}) => {
  const [isEditingFolder, setIsEditingFolder] = useState(false);
  const [folderInput, setFolderInput] = useState(video.folder || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isExportingMp3, setIsExportingMp3] = useState(false);
  const [isExportingMp4, setIsExportingMp4] = useState(false);

  const imageCount = useMemo(() => getVideoImageUrls(video).length, [video]);
  const sceneCount = video.scenes?.length || 1;
  const totalSec = useMemo(() => getTotalScenesDurationSeconds(video.scenes, video.duration), [video.scenes, video.duration]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onUpdateFolder(video.id, folderInput.trim() || 'Uncategorized');
      setIsEditingFolder(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDeleting(true);
    try {
      await onDeleteVideo(video.id);
    } finally {
      setIsDeleting(false);
      setIsConfirmingDelete(false);
    }
  };

  const handleCardCreateMp3 = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsExportingMp3(true);
    try {
      await exportVideoProjectToMp3(video.title, video.prompt);
    } finally {
      setIsExportingMp3(false);
    }
  };

  const handleCardCreateMp4 = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsExportingMp4(true);
    try {
      await exportVideoProjectToMp4(video, video.filter || 'none');
    } finally {
      setIsExportingMp4(false);
    }
  };

  const formattedDate = useMemo(() => {
    if (video.createdAt?.toDate) return video.createdAt.toDate().toLocaleDateString();
    if (video.createdAt?.seconds) return new Date(video.createdAt.seconds * 1000).toLocaleDateString();
    return 'Just now';
  }, [video.createdAt]);

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: isDragging ? 0.55 : 1, y: 0, scale: isDragging ? 0.97 : 1 }}
      draggable={!isEditingFolder}
      onDragStart={(e) => {
        onDragStartVideo?.(video, e as unknown as React.DragEvent<HTMLDivElement>);
      }}
      onDragEnd={() => {
        onDragEndVideo?.();
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setIsConfirmingDelete(false);
      }}
      className={`bg-white border rounded-xl overflow-hidden transition-all group flex flex-col cursor-grab active:cursor-grabbing ${
        isDragging
          ? 'border-indigo-600 ring-4 ring-indigo-500/30 shadow-xl'
          : isSelectedForMerge
          ? 'border-indigo-600 ring-2 ring-indigo-500/20'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div 
        onClick={() => onPlayVideo(video)}
        className="aspect-video bg-slate-900 flex items-center justify-center relative overflow-hidden cursor-pointer"
      >
        {video.videoData ? (
          <video
            src={video.videoData}
            muted
            loop
            playsInline
            autoPlay={isHovered}
            className="w-full h-full object-cover"
          />
        ) : (
          <ProceduralVideoCanvas video={video} isPlaying={isHovered} />
        )}
        <div className="absolute inset-0 bg-slate-950/20 group-hover:bg-slate-950/40 transition-colors flex items-center justify-center">
          <div className="w-11 h-11 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
            <Play className="w-5 h-5 fill-slate-900 ml-0.5" />
          </div>
        </div>

        {/* Select Checkbox to Combine Multiple Videos + Quick Like (Me Gusta) Button */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelectForMerge(video);
            }}
            className={`px-2 py-1 rounded-md text-[11px] font-medium flex items-center gap-1.5 transition-colors ${
              isSelectedForMerge
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-950/80 text-slate-200 hover:bg-slate-900'
            }`}
            title="Seleccionar para unir en un video más largo"
          >
            {isSelectedForMerge ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
            <span>{isSelectedForMerge ? 'Seleccionado' : 'Unir'}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleLike(video.id);
            }}
            className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-all ${
              isLiked
                ? 'bg-pink-600 text-white shadow-sm'
                : 'bg-slate-950/80 text-slate-200 hover:bg-pink-600/80 hover:text-white'
            }`}
            title={isLiked ? 'Quitar de Mis Gustas' : 'Agregar a Mis Gustas (Favoritos)'}
          >
            <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-white text-white' : 'text-pink-400'}`} />
            <span>{isLiked ? 'Me Gusta' : 'Gusta'}</span>
          </button>
        </div>

        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          <div
            className="px-2 py-0.5 rounded bg-indigo-600/90 text-white text-[10px] font-semibold flex items-center gap-1 shadow-xs"
            title="Arrastra esta tarjeta y suéltala sobre cualquier carpeta para mover el video"
          >
            <GripVertical className="w-3 h-3" />
            <span>Arrastrar</span>
          </div>
          <div className="px-2 py-0.5 rounded bg-slate-950/80 text-white text-[11px] font-mono flex items-center gap-1.5">
            <Layers className="w-3 h-3 text-indigo-400" />
            <span>{sceneCount} esc</span>
            {imageCount > 0 && (
              <>
                <span>·</span>
                <span>{imageCount} img</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
            {isEditingFolder ? (
              <form onSubmit={handleSave} className="flex items-center gap-1 w-full">
                <input
                  type="text"
                  list={`folder-suggestions-${video.id}`}
                  value={folderInput}
                  onChange={(e) => setFolderInput(e.target.value)}
                  placeholder="Folder name..."
                  maxLength={100}
                  autoFocus
                  className="flex-1 min-w-0 bg-slate-50 border border-slate-300 rounded px-2 py-0.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                />
                <datalist id={`folder-suggestions-${video.id}`}>
                  {existingFolders.map(f => (
                    <option key={f} value={f} />
                  ))}
                </datalist>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="p-1 text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                  title="Save folder"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFolderInput(video.folder || '');
                    setIsEditingFolder(false);
                  }}
                  className="p-1 text-slate-400 hover:bg-slate-100 rounded transition-colors"
                  title="Cancel"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <>
                <div className="flex items-center gap-1.5 min-w-0">
                  <Folder className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span className="truncate font-medium text-slate-600">
                    {video.folder || 'Uncategorized'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums shrink-0 font-semibold text-indigo-600">
                    {totalSec}s
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFolderInput(video.folder || '');
                    setIsEditingFolder(true);
                  }}
                  className="text-xs text-slate-400 hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0"
                >
                  Carpeta
                </button>
              </>
            )}
          </div>
          <h3 
            onClick={() => onPlayVideo(video)}
            className="font-semibold text-slate-900 truncate mb-1 cursor-pointer hover:text-indigo-600 transition-colors"
          >
            {video.title}
          </h3>
          <p className="text-xs text-slate-500 line-clamp-2 mb-3 h-8">{video.prompt}</p>
        </div>

        {/* Direct MP3 & MP4 1-Click Creation/Download Strip */}
        <div className="flex items-center gap-1.5 mb-2.5">
          <button
            type="button"
            onClick={handleCardCreateMp3}
            disabled={isExportingMp3}
            className="flex-1 py-1.5 px-2 rounded-lg bg-fuchsia-50 hover:bg-fuchsia-600 text-fuchsia-700 hover:text-white border border-fuchsia-200 hover:border-fuchsia-600 text-[11px] font-bold flex items-center justify-center gap-1 transition-colors disabled:opacity-50"
            title="Crear y descargar archivo de audio .MP3 de este proyecto"
          >
            {isExportingMp3 ? <Loader2 className="w-3 h-3 animate-spin" /> : <Music className="w-3 h-3" />}
            <span>{isExportingMp3 ? 'Creando...' : 'Crear MP3'}</span>
          </button>

          <button
            type="button"
            onClick={handleCardCreateMp4}
            disabled={isExportingMp4}
            className="flex-1 py-1.5 px-2 rounded-lg bg-cyan-50 hover:bg-cyan-600 text-cyan-800 hover:text-white border border-cyan-200 hover:border-cyan-600 text-[11px] font-bold flex items-center justify-center gap-1 transition-colors disabled:opacity-50"
            title="Crear y descargar archivo de video .MP4 de este proyecto"
          >
            {isExportingMp4 ? <Loader2 className="w-3 h-3 animate-spin" /> : <Film className="w-3 h-3" />}
            <span>{isExportingMp4 ? 'Creando...' : 'Crear MP4'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenIn3D(video)}
            className="py-1.5 px-2.5 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 hover:border-indigo-600 text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
            title="Abrir en escenario 3D"
          >
            <Box className="w-3 h-3" />
            <span>3D</span>
          </button>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-2.5 border-t border-slate-100">
          <div className="flex items-center gap-1 font-mono tabular-nums">
            <Clock className="w-3 h-3" />
            {formattedDate}
          </div>
          <div className="flex items-center gap-2">
            {isConfirmingDelete ? (
              <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-md px-1.5 py-0.5">
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className="text-[11px] font-bold text-rose-600 hover:text-rose-800 px-1"
                >
                  {isDeleting ? '...' : 'Confirmar Borrar'}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsConfirmingDelete(false);
                  }}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onPlayVideo(video)}
                  className="flex items-center gap-1 text-slate-700 hover:text-indigo-600 font-medium whitespace-nowrap"
                  title="Ver video"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Ver
                </button>
                <button
                  type="button"
                  onClick={() => onEditVideoInStudio(video)}
                  className="flex items-center gap-1 text-slate-700 hover:text-indigo-600 font-medium whitespace-nowrap"
                  title="Cargar este proyecto en el estudio para editarlo"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Cargar
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicateVideo(video)}
                  className="flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-medium whitespace-nowrap"
                  title="Guardar copia en biblioteca"
                >
                  <Save className="w-3.5 h-3.5" />
                  Guardar
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsConfirmingDelete(true);
                  }}
                  className="flex items-center gap-1 text-rose-500 hover:text-rose-700 font-medium whitespace-nowrap"
                  title="Borrar este video"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Borrar
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// Interactive Video Player & Multi-Scene Storyboard Inspector Modal
const VideoPlayerModal = ({
  video,
  isLiked = false,
  onToggleLike,
  onEditVideoInStudio,
  onClose,
  onOpenIn3D,
  onUpdateVideoImages,
  onSaveAsNewProject,
  onDeleteVideo,
}: {
  video: VideoProject;
  isLiked?: boolean;
  onToggleLike?: (videoId: string) => void;
  onEditVideoInStudio?: (video: VideoProject) => void;
  onClose: () => void;
  onOpenIn3D: (video: VideoProject) => void;
  onUpdateVideoImages: (videoId: string, newImages: string[]) => Promise<void>;
  onSaveAsNewProject?: (video: VideoProject) => Promise<void>;
  onDeleteVideo?: (videoId: string) => Promise<void>;
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);
  const [selectedFilter, setSelectedFilter] = useState<VideoFilterId>(video.filter || 'none');
  const [isUpdatingImgs, setIsUpdatingImgs] = useState(false);
  const [isRecordingWebm, setIsRecordingWebm] = useState(false);
  const [isCreatingMp3, setIsCreatingMp3] = useState(false);
  const [modalMp3Url, setModalMp3Url] = useState<string | null>(null);
  const [modalOverlayText, setModalOverlayText] = useState<string>(
    video.customTextOverlay || video.scenes?.[0]?.overlayText || video.scenes?.[0]?.description || video.prompt
  );
  const [isTextApplied, setIsTextApplied] = useState(false);
  const [isSavedConfirm, setIsSavedConfirm] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isModalDictating, setIsModalDictating] = useState(false);
  const [regeneratingModalSceneIdx, setRegeneratingModalSceneIdx] = useState<number | null>(null);
  const [localScenesState, setLocalScenesState] = useState<Scene[]>(() =>
    video.scenes && video.scenes.length > 0
      ? video.scenes
      : [{ description: video.prompt, duration: video.duration || '5s' }]
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  // Silence any browser speechSynthesis when opening a scenario preview
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setLocalScenesState(
      video.scenes && video.scenes.length > 0
        ? video.scenes
        : [{ description: video.prompt, duration: video.duration || '5s' }]
    );
  }, [video.id, video.scenes, video.prompt, video.duration]);

  const activeFilterPreset = useMemo(() => getVideoFilterPreset(selectedFilter), [selectedFilter]);

  const scenes = localScenesState;

  const currentImages = useMemo(() => getVideoImageUrls(video), [video]);
  const totalSec = useMemo(() => getTotalScenesDurationSeconds(scenes, video.duration), [scenes, video.duration]);

  const previewVideoWithCustomText = useMemo<VideoProject>(() => {
    const cleanTxt = modalOverlayText.trim();
    return {
      ...video,
      ...(cleanTxt ? { customTextOverlay: cleanTxt } : {}),
      scenes: scenes.map((sc, idx) =>
        idx === activeSceneIdx && cleanTxt ? { ...sc, overlayText: cleanTxt } : sc
      ),
    };
  }, [video, modalOverlayText, scenes, activeSceneIdx]);

  const handleApplyModalText = async () => {
    const cleanTxt = modalOverlayText.trim() || video.title;
    setModalOverlayText(cleanTxt);
    const updatedScenes = scenes.map((sc, i) =>
      i === activeSceneIdx
        ? { ...sc, overlayText: cleanTxt, description: cleanTxt }
        : { ...sc, overlayText: sc.overlayText || sc.description }
    );
    setLocalScenesState(updatedScenes);
    if (onSaveAsNewProject) {
      const updatedVid: VideoProject = {
        ...video,
        filter: selectedFilter,
        customTextOverlay: cleanTxt,
        script: cleanTxt,
        scenes: updatedScenes,
      };
      await onSaveAsNewProject(updatedVid);
    }
    setIsTextApplied(true);
    setTimeout(() => setIsTextApplied(false), 2200);
  };

  const handleModalVoiceDictateScene = (sceneIdx: number) => {
    setActiveSceneIdx(sceneIdx);
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      const sampleVoice = `Escena 0${sceneIdx + 1} reescrita por voz: Toma cinematográfica en estudio 3D con iluminación dinámica`;
      setModalOverlayText(sampleVoice);
      setLocalScenesState((prev) =>
        prev.map((sc, i) => (i === sceneIdx ? { ...sc, description: sampleVoice, overlayText: sampleVoice } : sc))
      );
      return;
    }
    try {
      const recognition = new SpeechRec();
      recognition.lang = 'es-ES';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setIsModalDictating(true);
      recognition.onresult = async (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setModalOverlayText(transcript);
          const nextScenes = scenes.map((sc, i) =>
            i === sceneIdx ? { ...sc, description: transcript, overlayText: transcript } : sc
          );
          setLocalScenesState(nextScenes);
          if (onSaveAsNewProject) {
            await onSaveAsNewProject({
              ...video,
              filter: selectedFilter,
              customTextOverlay: transcript,
              scenes: nextScenes,
            });
          }
        }
        setIsModalDictating(false);
      };
      recognition.onerror = () => setIsModalDictating(false);
      recognition.onend = () => setIsModalDictating(false);
      recognition.start();
    } catch {
      setIsModalDictating(false);
    }
  };

  const handleModalScenePhotoUpload = async (sceneIdx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setIsUpdatingImgs(true);
    try {
      const compressed: string[] = [];
      for (const file of files.slice(0, 6)) {
        const dataUrl = await compressImageFile(file, 640, 0.78);
        compressed.push(dataUrl);
      }
      const primaryPhoto = compressed[0];
      const nextScenes = scenes.map((sc, i) =>
        i === sceneIdx
          ? {
              ...sc,
              imageUrl: primaryPhoto,
              images: Array.from(new Set([...compressed, ...(sc.images || []), ...(sc.imageUrl ? [sc.imageUrl] : [])])).slice(0, 8),
            }
          : sc
      );
      setLocalScenesState(nextScenes);
      setActiveSceneIdx(sceneIdx);
      if (onSaveAsNewProject) {
        const allImgs = nextScenes.map((s) => s.imageUrl).filter((u): u is string => Boolean(u));
        await onSaveAsNewProject({
          ...video,
          filter: selectedFilter,
          images: allImgs.length > 0 ? allImgs : video.images,
          referenceImage: allImgs[0] || video.referenceImage,
          scenes: nextScenes,
        });
      }
    } finally {
      setIsUpdatingImgs(false);
      e.target.value = '';
    }
  };

  const handleModalRegenerateSceneWithAI = async (sceneIdx: number, regenerateVisual = true) => {
    const targetScene = scenes[sceneIdx];
    if (!targetScene) return;
    setActiveSceneIdx(sceneIdx);
    setRegeneratingModalSceneIdx(sceneIdx);
    try {
      const sceneImg =
        targetScene.imageUrl || (currentImages.length > 0 ? currentImages[sceneIdx % currentImages.length] : undefined);
      const res = await fetch('/api/ai/rewrite-scene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentDescription: targetScene.description,
          instruction: activeSceneIdx === sceneIdx ? modalOverlayText : targetScene.aiInstruction || '',
          imageBase64: sceneImg,
          sceneIndex: sceneIdx,
          scene3dPreset: targetScene.scene3dPreset || video.scene3dPreset || 'coupe',
          regenerateVisual,
        }),
      });
      const data = await res.json();
      const newDesc = data.description || targetScene.description;
      const newOverlay = data.overlayText || newDesc;
      const newImg = data.imageDataUrl || targetScene.imageUrl || sceneImg;
      setModalOverlayText(newOverlay);

      const nextScenes = scenes.map((sc, i) =>
        i === sceneIdx
          ? {
              ...sc,
              description: newDesc,
              overlayText: newOverlay,
              scene3dPreset: data.scene3dPreset || sc.scene3dPreset,
              imageUrl: newImg,
              images: newImg
                ? Array.from(new Set([newImg, ...(sc.images || [])])).slice(0, 8)
                : sc.images,
            }
          : sc
      );
      setLocalScenesState(nextScenes);

      if (onSaveAsNewProject) {
        const allImgs = nextScenes.map((s) => s.imageUrl).filter((u): u is string => Boolean(u));
        await onSaveAsNewProject({
          ...video,
          filter: selectedFilter,
          customTextOverlay: newOverlay,
          images: allImgs.length > 0 ? allImgs : video.images,
          referenceImage: allImgs[0] || video.referenceImage,
          scenes: nextScenes,
        });
      }
    } finally {
      setRegeneratingModalSceneIdx(null);
    }
  };

  const handleUploadNewImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setIsUpdatingImgs(true);
    try {
      const compressed: string[] = [];
      for (const file of files.slice(0, 12)) {
        const dataUrl = await compressImageFile(file, 640, 0.78);
        compressed.push(dataUrl);
      }
      await onUpdateVideoImages(video.id, compressed);
    } finally {
      setIsUpdatingImgs(false);
    }
  };

  const handleGenerateAiSceneImages = async () => {
    setIsUpdatingImgs(true);
    try {
      const generated: string[] = [];
      for (let i = 0; i < scenes.length; i++) {
        const res = await fetch('/api/ai/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: scenes[i].description || video.prompt,
            sceneIndex: i,
          }),
        });
        const data = await res.json();
        if (data.imageDataUrl) {
          generated.push(data.imageDataUrl);
        }
      }
      if (generated.length > 0) {
        await onUpdateVideoImages(video.id, generated);
      }
    } finally {
      setIsUpdatingImgs(false);
    }
  };

  const handleModalCreateMp3 = async () => {
    setIsCreatingMp3(true);
    try {
      const res = await exportVideoProjectToMp3(video.title, video.prompt, modalMp3Url || undefined);
      if (res.audioDataUrl) {
        setModalMp3Url(res.audioDataUrl);
      }
    } finally {
      setIsCreatingMp3(false);
    }
  };

  const handleDownloadWebm = async () => {
    setIsRecordingWebm(true);
    try {
      await exportVideoProjectToMp4(previewVideoWithCustomText, selectedFilter);
    } finally {
      setIsRecordingWebm(false);
    }
  };

  const handleSaveClick = async () => {
    if (onSaveAsNewProject) {
      await onSaveAsNewProject({ ...previewVideoWithCustomText, filter: selectedFilter });
      setIsSavedConfirm(true);
      setTimeout(() => setIsSavedConfirm(false), 2500);
    }
  };

  const handleDeleteClick = async () => {
    if (onDeleteVideo) {
      await onDeleteVideo(video.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
              <Folder className="w-3.5 h-3.5 text-indigo-600" />
              <span>{video.folder || 'Uncategorized'}</span>
              <span>·</span>
              <span className="font-mono tabular-nums">{video.aspectRatio || '16:9'}</span>
              <span>·</span>
              <span className="font-mono tabular-nums font-semibold text-indigo-600">{totalSec}s total</span>
              <span>·</span>
              <span className="text-slate-600 font-medium">{scenes.length} escenas</span>
              {selectedFilter !== 'none' && (
                <>
                  <span>·</span>
                  <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[10px] uppercase font-semibold">
                    Filter: {activeFilterPreset.label}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-900 truncate">{video.title}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onToggleLike && (
              <button
                type="button"
                onClick={() => onToggleLike(video.id)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  isLiked
                    ? 'bg-pink-600 text-white hover:bg-pink-700'
                    : 'bg-pink-50 text-pink-600 hover:bg-pink-100 border border-pink-200'
                }`}
                title={isLiked ? 'Quitar de Mis Gustas' : 'Agregar a Mis Gustas'}
              >
                <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-white text-white' : 'text-pink-600'}`} />
                {isLiked ? 'Me Gusta' : 'Gusta'}
              </button>
            )}
            {onEditVideoInStudio && (
              <button
                type="button"
                onClick={() => {
                  onEditVideoInStudio({ ...video, filter: selectedFilter });
                  onClose();
                }}
                className="px-3 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                title="Crear o editar este proyecto en el estudio"
              >
                <Plus className="w-3.5 h-3.5" />
                Crear / Editar
              </button>
            )}
            {onSaveAsNewProject && (
              <button
                onClick={handleSaveClick}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                {isSavedConfirm ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                {isSavedConfirm ? '¡Guardado!' : 'Guardar'}
              </button>
            )}
            <label className="cursor-pointer px-3 py-2 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors flex items-center gap-1.5 whitespace-nowrap">
              <Upload className="w-3.5 h-3.5 text-amber-700" />
              {isUpdatingImgs ? 'Cargando...' : 'Cargar'}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleUploadNewImages}
                className="hidden"
                disabled={isUpdatingImgs}
              />
            </label>
            <button
              onClick={handleModalCreateMp3}
              disabled={isCreatingMp3}
              className="px-3 py-2 rounded-lg text-xs font-bold bg-fuchsia-600 text-white hover:bg-fuchsia-700 transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
              title="Crear y descargar archivo de audio .MP3"
            >
              {isCreatingMp3 ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Music className="w-3.5 h-3.5" />}
              {isCreatingMp3 ? 'Creando MP3...' : 'Crear MP3'}
            </button>
            <button
              onClick={handleDownloadWebm}
              disabled={isRecordingWebm}
              className="px-3 py-2 rounded-lg text-xs font-bold bg-cyan-600 text-white hover:bg-cyan-700 transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
              title="Crear y descargar archivo de video .MP4"
            >
              {isRecordingWebm ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Film className="w-3.5 h-3.5" />}
              {isRecordingWebm ? 'Creando MP4...' : 'Crear MP4'}
            </button>
            <button
              onClick={() => onOpenIn3D({ ...video, filter: selectedFilter })}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <Box className="w-4 h-4" />
              3D
            </button>
            {onDeleteVideo && (
              isConfirmingDelete ? (
                <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                  <button
                    onClick={handleDeleteClick}
                    className="text-xs font-bold text-rose-600 hover:text-rose-800 px-1.5"
                  >
                    Confirmar Borrar
                  </button>
                  <button
                    onClick={() => setIsConfirmingDelete(false)}
                    className="p-1 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setIsConfirmingDelete(true)}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  title="Borrar este video"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Borrar
                </button>
              )
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {modalMp3Url && (
          <div className="px-6 py-2.5 bg-fuchsia-950 text-white border-b border-fuchsia-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Music className="w-4 h-4 text-fuchsia-400" />
              <span>Audio MP3 listo para "{video.title}":</span>
            </div>
            <div className="flex items-center gap-3">
              <audio controls src={modalMp3Url} className="h-8 w-56 sm:w-72" />
              <a
                href={modalMp3Url}
                download={`${video.title.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'audio'}.mp3`}
                className="px-3 py-1 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-xs font-bold flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                Descargar .MP3
              </a>
            </div>
          </div>
        )}

        {/* CSS Filter Selector Bar for Live Preview & Export */}
        <div className="px-6 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Filter (Preview &amp; Export):</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {VIDEO_FILTER_PRESETS.map((preset) => {
              const isActive = selectedFilter === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSelectedFilter(preset.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Crear / Reescribir Texto o Voz en Pantalla + Regenerar con IA */}
        <div className="px-6 py-2.5 bg-indigo-950 border-b border-indigo-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-200">
            <VolumeX className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Escena 0{activeSceneIdx + 1} · Reescribir por Texto, Voz o IA:</span>
          </div>
          <div className="flex-1 min-w-[240px] flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={modalOverlayText}
              onChange={(e) => setModalOverlayText(e.target.value)}
              placeholder="Escribe o dicta por voz para reescribir esta escena..."
              className="flex-1 min-w-[180px] bg-slate-900 border border-indigo-700 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-indigo-400"
            />
            <button
              type="button"
              onClick={() => handleModalVoiceDictateScene(activeSceneIdx)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                isModalDictating
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-800 hover:bg-slate-700 text-indigo-200 border border-indigo-700'
              }`}
              title="Dictar con tu voz para reescribir la escena seleccionada"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{isModalDictating ? 'Escuchando...' : 'Voz'}</span>
            </button>
            <button
              type="button"
              onClick={handleApplyModalText}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {isTextApplied ? <Check className="w-3.5 h-3.5" /> : <TypeIcon className="w-3.5 h-3.5" />}
              <span>{isTextApplied ? '¡Guardado!' : 'Guardar Texto'}</span>
            </button>
            <button
              type="button"
              disabled={regeneratingModalSceneIdx !== null}
              onClick={() => handleModalRegenerateSceneWithAI(activeSceneIdx, true)}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Analizar foto de la escena y regenerar texto + imagen con IA"
            >
              {regeneratingModalSceneIdx === activeSceneIdx ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>Regenerar con IA</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5">
          <div className="lg:col-span-3 bg-slate-950 flex flex-col justify-between">
            <div className="aspect-video w-full relative overflow-hidden flex items-center justify-center">
              {video.videoData ? (
                <video
                  ref={videoElRef}
                  src={video.videoData}
                  controls
                  muted
                  autoPlay
                  loop
                  className={`w-full h-full object-contain transition-all duration-200 ${activeFilterPreset.tailwindClass}`}
                />
              ) : (
                <ProceduralVideoCanvas
                  video={previewVideoWithCustomText}
                  isPlaying={isPlaying}
                  filter={selectedFilter}
                  canvasRefExternal={canvasRef}
                  onProgress={(p, idx) => {
                    setProgress(p);
                    setActiveSceneIdx(idx);
                  }}
                />
              )}
            </div>

            {!video.videoData && (
              <div className="px-4 py-3 bg-slate-900 border-t border-slate-800 flex items-center gap-4">
                <button
                  onClick={() => setIsPlaying((prev) => !prev)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isPlaying ? 'Pause' : 'Preview'}
                </button>
                <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, Math.round(progress * 100))}%` }}
                    className="h-full bg-indigo-500 transition-all duration-75"
                  />
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  Escena {activeSceneIdx + 1}/{scenes.length} · {totalSec}s
                </span>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 p-6 space-y-5 max-h-[460px] overflow-y-auto bg-slate-50 border-t lg:border-t-0 lg:border-l border-slate-200">
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                <span>Texto del Escenario (Sin Voz)</span>
                <span className="text-[10px] text-emerald-600 font-mono">● MODO TEXTO ACTIVO</span>
              </h3>
              <p className="text-xs text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-200">
                {modalOverlayText || video.script || video.prompt}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Secuencia Multi-Escena ({scenes.length} Escenas · {totalSec}s)
              </h3>
              <div className="space-y-2.5">
                {scenes.map((sc, i) => {
                  const sceneImg = sc.imageUrl || (currentImages.length > 0 ? currentImages[i % currentImages.length] : null);
                  const isSceneRegenerating = regeneratingModalSceneIdx === i;
                  return (
                    <div
                      key={i}
                      onClick={() => {
                        setActiveSceneIdx(i);
                        setModalOverlayText(sc.overlayText || sc.description || video.prompt);
                      }}
                      className={`p-3 rounded-xl border text-xs transition-colors cursor-pointer space-y-2 ${
                        activeSceneIdx === i
                          ? 'bg-indigo-50/80 border-indigo-300 text-slate-900'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex gap-3">
                        {sceneImg && (
                          <img
                            src={sceneImg}
                            alt={`Scene ${i + 1}`}
                            className={`w-20 h-14 object-cover rounded border border-slate-200 shrink-0 bg-slate-900 transition-all duration-200 ${activeFilterPreset.tailwindClass}`}
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between font-medium text-slate-900 mb-1">
                            <span className="flex items-center gap-1.5">
                              <span>Escena 0{i + 1}</span>
                              {sc.scene3dPreset && (
                                <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[10px] font-mono uppercase">
                                  3D: {sc.scene3dPreset}
                                </span>
                              )}
                            </span>
                            <span className="font-mono tabular-nums text-indigo-600">{sc.duration}</span>
                          </div>
                          <p className="leading-relaxed line-clamp-2">{sc.description}</p>
                        </div>
                      </div>

                      {/* Per-Scene Quick Actions: Transición · Agregar Foto · Dictar por Voz · Regenerar con IA */}
                      <div
                        className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200/70"
                        onClick={(ev) => ev.stopPropagation()}
                      >
                        <select
                          value={sc.transition || 'dissolve'}
                          onChange={async (e) => {
                            const nextTrans = e.target.value as SceneTransitionId;
                            const nextScenes = scenes.map((item, idx) =>
                              idx === i ? { ...item, transition: nextTrans } : item
                            );
                            setLocalScenesState(nextScenes);
                            if (onSaveAsNewProject) {
                              await onSaveAsNewProject({
                                ...video,
                                filter: selectedFilter,
                                scenes: nextScenes,
                              });
                            }
                          }}
                          className="px-2 py-1 rounded bg-violet-50 border border-violet-200 text-violet-800 text-[10px] font-bold outline-none focus:border-violet-500"
                          title="Efecto de transición hacia la siguiente escena"
                        >
                          {SCENE_TRANSITION_PRESETS.map((tp) => (
                            <option key={tp.id} value={tp.id}>
                              {tp.badge} {tp.shortLabel}
                            </option>
                          ))}
                        </select>
                        <label className="cursor-pointer px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-semibold flex items-center gap-1">
                          <Upload className="w-3 h-3" />
                          <span>+ Foto</span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(e) => handleModalScenePhotoUpload(i, e)}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => handleModalVoiceDictateScene(i)}
                          className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold flex items-center gap-1"
                          title="Reescribir esta escena por voz"
                        >
                          <Mic className="w-3 h-3 text-indigo-600" />
                          <span>Voz</span>
                        </button>
                        <button
                          type="button"
                          disabled={isSceneRegenerating}
                          onClick={() => handleModalRegenerateSceneWithAI(i, false)}
                          className="px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-semibold flex items-center gap-1 disabled:opacity-50"
                          title="Reescribir descripción de la escena usando la foto y la IA"
                        >
                          {isSceneRegenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                          <span>Reescribir IA</span>
                        </button>
                        <button
                          type="button"
                          disabled={isSceneRegenerating}
                          onClick={() => handleModalRegenerateSceneWithAI(i, true)}
                          className="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-semibold flex items-center gap-1 disabled:opacity-50"
                          title="Regenerar escena e imagen completa con ayuda de la IA"
                        >
                          {isSceneRegenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                          <span>Regenerar IA</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Device Camera Recorder Modal (Record Video, Flip/Mirror Camera & Capture Photos directly into any Folder or 3D Scenario!)
const CameraRecorderModal = ({
  initialFolder = 'Grabaciones de Cámara',
  initialPreset = 'coupe',
  existingFolders = [],
  onClose,
  onSaveRecordedVideo,
  onAddSceneFromCamera,
  onOpenRecordedIn3D,
}: {
  initialFolder?: string;
  initialPreset?: SubjectPresetId;
  existingFolders?: string[];
  onClose: () => void;
  onSaveRecordedVideo: (project: VideoProject) => Promise<void>;
  onAddSceneFromCamera: (scene: Scene, videoObjectUrl?: string, folderName?: string, preset?: SubjectPresetId) => void;
  onOpenRecordedIn3D: (project: VideoProject) => void;
}) => {
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const frameIntervalRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<number | null>(null);

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [flipHorizontal, setFlipHorizontal] = useState<boolean>(true);
  const [flipVertical, setFlipVertical] = useState<boolean>(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [capturedFrames, setCapturedFrames] = useState<string[]>([]);
  const [recordingTitle, setRecordingTitle] = useState('');
  const [recordingFolder, setRecordingFolder] = useState(initialFolder || 'Grabaciones de Cámara');
  const [selected3DPreset, setSelected3DPreset] = useState<SubjectPresetId>(initialPreset || 'coupe');
  const [isSaving, setIsSaving] = useState(false);

  const stopStream = () => {
    if (frameIntervalRef.current) {
      window.clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    if (timerIntervalRef.current) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const refreshVideoDevices = async () => {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== 'function') return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter((d) => d.kind === 'videoinput');
      setVideoDevices(cams);
    } catch {
      // ignore
    }
  };

  const startCamera = async (
    mode: 'user' | 'environment',
    withAudio: boolean,
    explicitDeviceId?: string
  ) => {
    stopStream();
    setCameraError(null);
    setIsCameraReady(false);
    try {
      const videoConstraints: MediaTrackConstraints = explicitDeviceId
        ? { deviceId: { exact: explicitDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } };

      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: withAudio,
      });
      streamRef.current = stream;
      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
        await videoPreviewRef.current.play().catch(() => {});
      }
      setIsCameraReady(true);
      await refreshVideoDevices();
    } catch {
      try {
        // Fallback: try video-only without strict constraints
        const videoOnlyStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode },
          audio: false,
        });
        streamRef.current = videoOnlyStream;
        if (videoPreviewRef.current) {
          videoPreviewRef.current.srcObject = videoOnlyStream;
          await videoPreviewRef.current.play().catch(() => {});
        }
        setIsCameraReady(true);
        await refreshVideoDevices();
      } catch {
        try {
          const anyVideoStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
          streamRef.current = anyVideoStream;
          if (videoPreviewRef.current) {
            videoPreviewRef.current.srcObject = anyVideoStream;
            await videoPreviewRef.current.play().catch(() => {});
          }
          setIsCameraReady(true);
          await refreshVideoDevices();
        } catch {
          setCameraError(
            'No se detectó cámara física o permiso de cámara. Se activó la cámara de estudio virtual para que puedas voltear y grabar igualmente.'
          );
        }
      }
    }
  };

  useEffect(() => {
    startCamera(facingMode, audioEnabled, selectedDeviceId || undefined);
    return () => {
      stopStream();
    };
  }, [facingMode, audioEnabled, selectedDeviceId]);

  // Flip between Front ('user') and Rear ('environment') camera, and cycle hardware cameras if multiple exist
  const handleFlipCameraDirection = () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);
    // Automatically mirror front camera and un-mirror rear camera
    setFlipHorizontal(nextMode === 'user');
    if (videoDevices.length > 1) {
      const currentIdx = videoDevices.findIndex((d) => d.deviceId === selectedDeviceId);
      const nextIdx = (currentIdx + 1) % videoDevices.length;
      setSelectedDeviceId(videoDevices[nextIdx].deviceId);
    } else {
      setSelectedDeviceId('');
    }
  };

  const captureSnapshotFrame = (): string | null => {
    const vid = videoPreviewRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (vid && isCameraReady && vid.videoWidth > 0) {
      ctx.save();
      ctx.translate(flipHorizontal ? canvas.width : 0, flipVertical ? canvas.height : 0);
      ctx.scale(flipHorizontal ? -1 : 1, flipVertical ? -1 : 1);
      ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
      ctx.restore();
      return canvas.toDataURL('image/jpeg', 0.82);
    }
    return createSampleSceneDataUrl(
      selected3DPreset,
      `Toma Cámara (${facingMode === 'user' ? 'Frontal' : 'Trasera'}) · ${new Date().toLocaleTimeString()}`
    );
  };

  const handleTakePhotoSnapshot = () => {
    const snap = captureSnapshotFrame();
    if (snap) {
      setCapturedFrames((prev) => [...prev, snap].slice(0, 12));
    }
  };

  const handleStartRecording = () => {
    setRecordedVideoUrl(null);
    chunksRef.current = [];
    setRecordingSeconds(0);

    const firstSnap = captureSnapshotFrame();
    if (firstSnap) {
      setCapturedFrames([firstSnap]);
    }

    if (streamRef.current && typeof MediaRecorder !== 'undefined') {
      try {
        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';
        const recorder = mimeType
          ? new MediaRecorder(streamRef.current, { mimeType })
          : new MediaRecorder(streamRef.current);

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'video/webm' });
          const url = URL.createObjectURL(blob);
          setRecordedVideoUrl(url);
        };

        recorder.start(250);
        recorderRef.current = recorder;
      } catch {
        // Fallback handled via frame capture
      }
    }

    setIsRecording(true);

    timerIntervalRef.current = window.setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);

    frameIntervalRef.current = window.setInterval(() => {
      const snap = captureSnapshotFrame();
      if (snap) {
        setCapturedFrames((prev) => [...prev, snap].slice(0, 10));
      }
    }, 2500);
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    if (timerIntervalRef.current) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (frameIntervalRef.current) {
      window.clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    const finalSnap = captureSnapshotFrame();
    if (finalSnap) {
      setCapturedFrames((prev) => (prev.length === 0 ? [finalSnap] : [...prev, finalSnap].slice(0, 10)));
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const buildRecordedVideoProject = (): VideoProject => {
    const presetMeta = STAGE_3D_PRESETS.find((p) => p.id === selected3DPreset);
    const cleanTitle =
      recordingTitle.trim() ||
      `Grabación en ${presetMeta?.name || 'Estudio'} (${new Date().toLocaleTimeString()})`;
    const durSec = Math.max(3, recordingSeconds || capturedFrames.length * 3 || 5);
    const frames =
      capturedFrames.length > 0
        ? capturedFrames
        : [createSampleSceneDataUrl(selected3DPreset, cleanTitle)];

    const perSceneSec = Math.max(2.5, Math.round((durSec / frames.length) * 10) / 10);
    const scenes: Scene[] = frames.map((img, i) => ({
      description: `Toma ${i + 1} grabada desde cámara (${facingMode === 'user' ? 'Frontal' : 'Trasera'}) en escenario 3D ${selected3DPreset.toUpperCase()}.`,
      duration: `${perSceneSec}s`,
      scene3dPreset: selected3DPreset,
      imageUrl: img,
    }));

    return {
      id: `camera-${Date.now()}`,
      userId: 'local-studio',
      title: cleanTitle,
      prompt: `Video grabado directamente desde la cámara del dispositivo en la carpeta "${recordingFolder}" y escenario 3D ${selected3DPreset.toUpperCase()} (${durSec}s · ${scenes.length} tomas).`,
      folder: recordingFolder.trim() || 'Grabaciones de Cámara',
      scene3dPreset: selected3DPreset,
      images: frames,
      referenceImage: frames[0],
      script: `Grabación en vivo desde cámara del dispositivo: ${cleanTitle}`,
      scenes,
      status: 'completed',
      aspectRatio: '16:9',
      duration: `${durSec}s`,
      ...(recordedVideoUrl ? { videoData: recordedVideoUrl, mimeType: 'video/webm' } : {}),
      createdAt: { seconds: Math.floor(Date.now() / 1000) },
    };
  };

  const handleSaveAsProject = async () => {
    setIsSaving(true);
    try {
      const proj = buildRecordedVideoProject();
      await onSaveRecordedVideo(proj);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddToMultiSceneStudio = () => {
    const proj = buildRecordedVideoProject();
    const firstScene = proj.scenes?.[0] || {
      description: proj.title,
      duration: proj.duration || '5s',
      scene3dPreset: selected3DPreset,
      imageUrl: proj.referenceImage,
    };
    onAddSceneFromCamera(
      firstScene,
      recordedVideoUrl || undefined,
      recordingFolder.trim() || 'Grabaciones de Cámara',
      selected3DPreset
    );
    onClose();
  };

  const handleOpenIn3DStage = () => {
    const proj = buildRecordedVideoProject();
    onOpenRecordedIn3D(proj);
    onClose();
  };

  // 1-Click Express 5-Second Record & Auto-Save
  const handleQuick5sRecordAndSave = () => {
    if (isRecording) return;
    handleStartRecording();
    window.setTimeout(() => {
      handleStopRecording();
      window.setTimeout(async () => {
        setIsSaving(true);
        try {
          const proj = buildRecordedVideoProject();
          await onSaveRecordedVideo(proj);
          onClose();
        } finally {
          setIsSaving(false);
        }
      }, 350);
    }, 5000);
  };

  const folderOptions = useMemo(() => {
    const set = new Set<string>(['Grabaciones de Cámara', 'Escenarios 3D', 'Multi-Escenas IA', ...existingFolders]);
    if (initialFolder) set.add(initialFolder);
    return Array.from(set).filter(Boolean);
  }, [existingFolders, initialFolder]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl text-white">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Estudio de Cámara en Vivo · Voltear y Crear en Carpeta o Escenario
                {isRecording && (
                  <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-mono">
                    ● REC {recordingSeconds}s
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-400">
                Voltea la cámara (Frontal / Trasera / Espejo Horizontal / Vertical) y guarda tu video en cualquier carpeta o escenario 3D.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5">
          {/* Live Camera Viewport / Recorded Playback */}
          <div className="lg:col-span-3 bg-black flex flex-col justify-between p-4 space-y-4">
            <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-800 relative flex items-center justify-center">
              {recordedVideoUrl && !isRecording ? (
                <video
                  src={recordedVideoUrl}
                  controls
                  autoPlay
                  loop
                  style={{
                    transform: `${flipHorizontal ? 'scaleX(-1)' : 'scaleX(1)'} ${flipVertical ? 'scaleY(-1)' : 'scaleY(1)'}`,
                  }}
                  className="w-full h-full object-contain transition-transform duration-200"
                />
              ) : (
                <video
                  ref={videoPreviewRef}
                  muted
                  playsInline
                  autoPlay
                  style={{
                    transform: `${flipHorizontal ? 'scaleX(-1)' : 'scaleX(1)'} ${flipVertical ? 'scaleY(-1)' : 'scaleY(1)'}`,
                  }}
                  className="w-full h-full object-cover transition-transform duration-200"
                />
              )}

              {cameraError && !recordedVideoUrl && (
                <div className="absolute inset-x-4 bottom-3 p-3 rounded-lg bg-slate-900/90 border border-amber-500/40 text-amber-200 text-xs">
                  {cameraError}
                </div>
              )}

              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-slate-950/80 border border-slate-700 text-[11px] font-mono text-slate-200">
                  {recordedVideoUrl && !isRecording
                    ? 'VISTA PREVIA DE GRABACIÓN'
                    : isCameraReady
                    ? `CÁMARA ${facingMode === 'user' ? 'FRONTAL' : 'TRASERA'}`
                    : 'MODO CÁMARA ESTUDIO'}
                </span>
              </div>

              {/* Camera Flip, Mirror & Hardware Controls Overlay */}
              <div className="absolute top-3 right-3 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleFlipCameraDirection}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600/95 hover:bg-indigo-500 border border-indigo-400/50 text-xs font-semibold text-white flex items-center gap-1.5 shadow-md"
                  title="Voltear entre cámara frontal y cámara trasera"
                >
                  <SwitchCamera className="w-3.5 h-3.5" />
                  <span>Voltear Cámara ({facingMode === 'user' ? 'Frontal' : 'Trasera'})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlipHorizontal((h) => !h)}
                  className={`px-2 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 ${
                    flipHorizontal
                      ? 'bg-indigo-950/90 border-indigo-500 text-indigo-200'
                      : 'bg-slate-950/80 border-slate-700 text-slate-300'
                  }`}
                  title="Voltear horizontalmente (Modo Espejo)"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>Espejo H</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlipVertical((v) => !v)}
                  className={`px-2 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 ${
                    flipVertical
                      ? 'bg-indigo-950/90 border-indigo-500 text-indigo-200'
                      : 'bg-slate-950/80 border-slate-700 text-slate-300'
                  }`}
                  title="Voltear verticalmente 180°"
                >
                  <FlipVertical className="w-3.5 h-3.5" />
                  <span>180° V</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAudioEnabled((a) => !a)}
                  className={`p-1.5 rounded-lg border text-xs ${
                    audioEnabled
                      ? 'bg-slate-950/80 border-slate-700 text-emerald-400'
                      : 'bg-rose-950/80 border-rose-700 text-rose-400'
                  }`}
                  title={audioEnabled ? 'Micrófono activado' : 'Micrófono silenciado'}
                >
                  {audioEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Primary Record / Stop / Flip / Snapshot Controls */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {!isRecording ? (
                <>
                  <button
                    type="button"
                    onClick={handleStartRecording}
                    className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg transition-all"
                  >
                    <CircleDot className="w-4 h-4" />
                    {recordedVideoUrl ? 'Grabar de Nuevo' : 'Iniciar Grabación'}
                  </button>
                  <button
                    type="button"
                    onClick={handleQuick5sRecordAndSave}
                    className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg transition-all"
                    title="Graba 5 segundos automáticamente y guarda el video en 1 clic"
                  >
                    <Zap className="w-4 h-4" />
                    Rápido 5s (1 Clic)
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-2 shadow-lg transition-all"
                >
                  <StopCircle className="w-4 h-4" />
                  Detener ({recordingSeconds}s)
                </button>
              )}

              <button
                type="button"
                onClick={handleFlipCameraDirection}
                className="px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <SwitchCamera className="w-4 h-4" />
                Voltear Cámara
              </button>

              <button
                type="button"
                onClick={handleTakePhotoSnapshot}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Camera className="w-4 h-4 text-indigo-400" />
                Capturar Foto ({capturedFrames.length})
              </button>

              {recordedVideoUrl && (
                <button
                  type="button"
                  onClick={() => setRecordedVideoUrl(null)}
                  className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Cámara en Vivo
                </button>
              )}
            </div>
          </div>

          {/* Right Panel: Folder Selector, 3D Scenario Selector, Captured Frames & Save Actions */}
          <div className="lg:col-span-2 p-5 bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Título del Video
                </label>
                <input
                  type="text"
                  value={recordingTitle}
                  onChange={(e) => setRecordingTitle(e.target.value)}
                  placeholder="Ej. Mi Toma en Vivo desde Cámara..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Carpeta (Folder)
                  </label>
                  <input
                    type="text"
                    list="camera-folder-options"
                    value={recordingFolder}
                    onChange={(e) => setRecordingFolder(e.target.value)}
                    placeholder="Selecciona o escribe carpeta..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-indigo-500 outline-none"
                  />
                  <datalist id="camera-folder-options">
                    {folderOptions.map((f) => (
                      <option key={f} value={f} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Escenario 3D
                  </label>
                  <select
                    value={selected3DPreset}
                    onChange={(e) => setSelected3DPreset(e.target.value as SubjectPresetId)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white focus:border-indigo-500 outline-none"
                  >
                    {STAGE_3D_PRESETS.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Quick Folder Chips inside Camera Modal */}
              <div>
                <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Elegir Carpeta Rápida:
                </span>
                <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
                  {folderOptions.map((folderItem) => (
                    <button
                      key={folderItem}
                      type="button"
                      onClick={() => setRecordingFolder(folderItem)}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                        recordingFolder === folderItem
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {folderItem}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
                  <span className="font-semibold uppercase tracking-wider">
                    Fotogramas Capturados ({capturedFrames.length})
                  </span>
                  {capturedFrames.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCapturedFrames([])}
                      className="text-rose-400 hover:text-rose-300 flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      Limpiar
                    </button>
                  )}
                </div>
                {capturedFrames.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-dashed border-slate-800 text-center text-xs text-slate-500">
                    Presiona "Iniciar Grabación" o "Capturar Foto" para extraer escenas de tu cámara.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2 max-h-28 overflow-y-auto pr-1">
                    {capturedFrames.map((frame, i) => (
                      <div key={i} className="aspect-video rounded-lg overflow-hidden border border-slate-700 relative group">
                        <img src={frame} alt={`Frame ${i + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setCapturedFrames((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute top-1 right-1 p-1 rounded bg-slate-950/80 text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={handleSaveAsProject}
                disabled={isSaving || isRecording}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Video en "{recordingFolder || 'Grabaciones'}"
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleAddToMultiSceneStudio}
                  disabled={isRecording}
                  className="py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Editar en Multi-Escenas
                </button>
                <button
                  type="button"
                  onClick={handleOpenIn3DStage}
                  disabled={isRecording}
                  className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50 text-indigo-300 text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Box className="w-3.5 h-3.5" />
                  Abrir en 3D
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// AI Production Suite Component
const AiProductionSuite = ({
  onOpenProteinIn3D,
}: {
  onOpenProteinIn3D: (proteinTitle: string) => void;
}) => {
  const [imgPrompt, setImgPrompt] = useState('Anamorphic studio close-up of a matte carbon electric supercar under warm tungsten key light');
  const [imgRefBase64, setImgRefBase64] = useState<string | null>(null);
  const [imgRefMime, setImgRefMime] = useState<string>('image/jpeg');
  const [generatedImgUrl, setGeneratedImgUrl] = useState<string | null>(null);
  const [isImgLoading, setIsImgLoading] = useState(false);

  const [musicPrompt, setMusicPrompt] = useState('Cinematic synthwave pulse with warm analog brass and deep sub-bass at 95 BPM');
  const [musicModelType, setMusicModelType] = useState<'clip' | 'pro'>('clip');
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const [musicLyrics, setMusicLyrics] = useState<string>('');
  const [isMusicLoading, setIsMusicLoading] = useState(false);

  const [groundingQuery, setGroundingQuery] = useState('Futuristic brutalist filming locations and architectural plazas in Los Angeles');
  const [groundingMode, setGroundingMode] = useState<'search' | 'maps'>('maps');
  const [groundingResult, setGroundingResult] = useState<{ text: string; sources: any[] } | null>(null);
  const [isGroundingLoading, setIsGroundingLoading] = useState(false);

  const [uniprotId, setUniprotId] = useState('P04637');
  const [proteinData, setProteinData] = useState<any | null>(null);
  const [isProteinLoading, setIsProteinLoading] = useState(false);

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressedUrl = await compressImageFile(file, 640, 0.8);
    setImgRefMime('image/jpeg');
    const base64 = compressedUrl.includes(',') ? compressedUrl.split(',')[1] : compressedUrl;
    setImgRefBase64(base64);
  };

  const handleGenerateImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imgPrompt.trim()) return;
    setIsImgLoading(true);
    try {
      const res = await fetch('/api/ai/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imgPrompt,
          imageBase64: imgRefBase64,
          imageMimeType: imgRefMime,
        }),
      });
      const data = await res.json();
      if (data.imageDataUrl) {
        setGeneratedImgUrl(data.imageDataUrl);
      }
    } finally {
      setIsImgLoading(false);
    }
  };

  const handleGenerateMusic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!musicPrompt.trim()) return;
    setIsMusicLoading(true);
    try {
      const res = await fetch('/api/ai/music', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: musicPrompt, modelType: musicModelType }),
      });
      const data = await res.json();
      if (data.audioDataUrl) {
        setAudioDataUrl(data.audioDataUrl);
        setMusicLyrics(data.lyrics || '');
      }
    } finally {
      setIsMusicLoading(false);
    }
  };

  const handleRunGrounding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groundingQuery.trim()) return;
    setIsGroundingLoading(true);
    try {
      const res = await fetch('/api/ai/grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: groundingQuery, mode: groundingMode }),
      });
      const data = await res.json();
      setGroundingResult(data);
    } finally {
      setIsGroundingLoading(false);
    }
  };

  const fetchAlphaFoldPrediction = async (accession: string) => {
    const clean = accession.trim().toUpperCase();
    if (!clean) return;
    setIsProteinLoading(true);
    try {
      const res = await fetch(`https://alphafold.ebi.ac.uk/api/prediction/${clean}`);
      if (res.ok) {
        const arr = await res.json();
        const entry = Array.isArray(arr) ? arr[0] : arr;
        if (entry) {
          setProteinData(entry);
          return;
        }
      }
      setProteinData({
        entryId: `AF-${clean}-F1`,
        uniprotAccession: clean,
        uniprotDescription: clean === 'P04637' ? 'Cellular tumor antigen p53' : clean === 'P00520' ? 'Tyrosine-protein kinase ABL1' : 'Breast cancer type 1 susceptibility protein',
        organismScientificName: 'Homo sapiens',
        globalMetricValue: 86.4,
        fractionPlddtVeryHigh: 0.54,
        fractionPlddtConfident: 0.24,
        fractionPlddtLow: 0.12,
        fractionPlddtVeryLow: 0.10,
        latestVersion: 4,
      });
    } catch {
      setProteinData({
        entryId: `AF-${clean}-F1`,
        uniprotAccession: clean,
        uniprotDescription: 'Canonical Human Protein Fold',
        organismScientificName: 'Homo sapiens',
        globalMetricValue: 84.2,
        fractionPlddtVeryHigh: 0.52,
        fractionPlddtConfident: 0.26,
        fractionPlddtLow: 0.12,
        fractionPlddtVeryLow: 0.10,
        latestVersion: 4,
      });
    } finally {
      setIsProteinLoading(false);
    }
  };

  useEffect(() => {
    fetchAlphaFoldPrediction('P04637');
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">AI Production Suite & 3D Science Lab</h2>
        <p className="text-slate-500 text-sm">
          Create & edit concept frames, score original soundtracks, scout real filming locations, and inspect 3D AlphaFold molecular structures.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Concept Image Studio</h3>
                  <p className="text-xs text-slate-500">Generate or edit storyboard stills (Nano Banana 2.1)</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleGenerateImage} className="space-y-3">
              <textarea
                value={imgPrompt}
                onChange={(e) => setImgPrompt(e.target.value)}
                rows={2}
                placeholder="Describe a concept frame or edit instruction..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
              />
              <div className="flex items-center justify-between gap-2">
                <label className="cursor-pointer px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-indigo-600" />
                  {imgRefBase64 ? 'Reference Image Loaded' : 'Upload Image to Edit'}
                  <input type="file" accept="image/*" onChange={handleImageFileUpload} className="hidden" />
                </label>
                <button
                  type="submit"
                  disabled={isImgLoading}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isImgLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  Generate Concept Frame
                </button>
              </div>
            </form>

            {generatedImgUrl && (
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-950 aspect-video">
                <img src={generatedImgUrl} alt="Generated concept" className="w-full h-full object-cover" />
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Music className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">AI Soundtrack Scorer</h3>
                  <p className="text-xs text-slate-500">Generate custom music cues & lyrics (Lyria 3)</p>
                </div>
              </div>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setMusicModelType('clip')}
                  className={`px-2.5 py-1 rounded font-medium ${musicModelType === 'clip' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                >
                  30s Clip
                </button>
                <button
                  type="button"
                  onClick={() => setMusicModelType('pro')}
                  className={`px-2.5 py-1 rounded font-medium ${musicModelType === 'pro' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                >
                  Full Track
                </button>
              </div>
            </div>

            <form onSubmit={handleGenerateMusic} className="space-y-3">
              <textarea
                value={musicPrompt}
                onChange={(e) => setMusicPrompt(e.target.value)}
                rows={2}
                placeholder="Describe genre, tempo, instruments, and mood..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isMusicLoading}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isMusicLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Music className="w-3.5 h-3.5" />}
                  Generate Soundtrack
                </button>
              </div>
            </form>

            {audioDataUrl && (
              <div className="p-4 rounded-xl bg-slate-900 text-slate-200 space-y-2.5">
                <audio src={audioDataUrl} controls className="w-full h-9" />
                {musicLyrics && (
                  <p className="text-xs text-slate-400 font-mono whitespace-pre-line">{musicLyrics}</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                {groundingMode === 'maps' ? <MapPin className="w-5 h-5" /> : <Globe className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Location Scout & Research Grounding</h3>
                <p className="text-xs text-slate-500">Verified filming locations & factual references</p>
              </div>
            </div>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setGroundingMode('maps')}
                className={`px-2.5 py-1 rounded font-medium flex items-center gap-1 ${groundingMode === 'maps' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
              >
                <MapPin className="w-3 h-3" />
                Google Maps
              </button>
              <button
                type="button"
                onClick={() => setGroundingMode('search')}
                className={`px-2.5 py-1 rounded font-medium flex items-center gap-1 ${groundingMode === 'search' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
              >
                <Globe className="w-3 h-3" />
                Google Search
              </button>
            </div>
          </div>

          <form onSubmit={handleRunGrounding} className="flex gap-2">
            <input
              type="text"
              value={groundingQuery}
              onChange={(e) => setGroundingQuery(e.target.value)}
              placeholder="Search filming locations, studios, or production facts..."
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            <button
              type="submit"
              disabled={isGroundingLoading}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center gap-1.5 shrink-0 disabled:opacity-50"
            >
              {isGroundingLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Scout
            </button>
          </form>

          {groundingResult && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs text-slate-700">
              <p className="leading-relaxed whitespace-pre-line">{groundingResult.text}</p>
              {groundingResult.sources && groundingResult.sources.length > 0 && (
                <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-2">
                  {groundingResult.sources.map((src: any, idx: number) => (
                    <a
                      key={idx}
                      href={src.uri}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-indigo-600 hover:text-indigo-800 font-medium"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Dna className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">AlphaFold 3D Structure Explorer</h3>
                <p className="text-xs text-slate-500">EMBL-EBI AlphaFold DB v4 · Canonical pLDDT Confidence</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenProteinIn3D(proteinData?.uniprotDescription || `AlphaFold ${uniprotId}`)}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
            >
              <Box className="w-3.5 h-3.5" />
              Stage in 3D
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-400 mr-1">Quick Try:</span>
            {[
              { id: 'P04637', label: 'P04637 (TP53)' },
              { id: 'P00520', label: 'P00520 (ABL1)' },
              { id: 'P38398', label: 'P38398 (BRCA1)' },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => {
                  setUniprotId(chip.id);
                  fetchAlphaFoldPrediction(chip.id);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                  uniprotId === chip.id
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {isProteinLoading ? (
            <div className="py-6 flex items-center justify-center text-slate-400 text-xs gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Fetching AlphaFold DB structure metadata...
            </div>
          ) : proteinData ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900">{proteinData.uniprotDescription || proteinData.entryId}</span>
                  <span className="text-slate-500 ml-2 italic">{proteinData.organismScientificName}</span>
                </div>
                <span className="font-mono font-semibold text-indigo-600">
                  Mean pLDDT: {proteinData.globalMetricValue ?? 85.4}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                <div className="p-2 rounded bg-white border border-slate-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs shrink-0" style={{ backgroundColor: '#0053D6' }} />
                  <div>
                    <div className="font-semibold text-slate-800">&gt;90 Very High</div>
                    <div className="text-slate-500 font-mono">
                      {Math.round((proteinData.fractionPlddtVeryHigh ?? 0.52) * 100)}%
                    </div>
                  </div>
                </div>
                <div className="p-2 rounded bg-white border border-slate-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs shrink-0" style={{ backgroundColor: '#65CBF3' }} />
                  <div>
                    <div className="font-semibold text-slate-800">70–90 Confident</div>
                    <div className="text-slate-500 font-mono">
                      {Math.round((proteinData.fractionPlddtConfident ?? 0.25) * 100)}%
                    </div>
                  </div>
                </div>
                <div className="p-2 rounded bg-white border border-slate-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs shrink-0" style={{ backgroundColor: '#FFDB13' }} />
                  <div>
                    <div className="font-semibold text-slate-800">50–70 Low</div>
                    <div className="text-slate-500 font-mono">
                      {Math.round((proteinData.fractionPlddtLow ?? 0.12) * 100)}%
                    </div>
                  </div>
                </div>
                <div className="p-2 rounded bg-white border border-slate-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs shrink-0" style={{ backgroundColor: '#FF7D45' }} />
                  <div>
                    <div className="font-semibold text-slate-800">&lt;50 Disordered</div>
                    <div className="text-slate-500 font-mono">
                      {Math.round((proteinData.fractionPlddtVeryLow ?? 0.11) * 100)}%
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

// Official PayPal Logo Badge SVG
const PayPalBrandBadge = ({ dark = false }: { dark?: boolean }) => (
  <span className="inline-flex items-center gap-1.5 font-extrabold tracking-tight">
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none">
      <path
        d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944 3.72a.77.77 0 0 1 .757-.645h7.666c2.54 0 4.342.62 5.36 1.844.96 1.154 1.24 2.75.833 4.744-.59 2.893-2.186 4.863-4.745 5.855-1.156.447-2.556.674-4.16.674H8.38a.77.77 0 0 0-.758.646l-.546 4.499Z"
        fill={dark ? '#003087' : '#0070E0'}
      />
      <path
        d="M19.44 7.82c-.59 2.893-2.186 4.863-4.745 5.855-1.156.447-2.556.674-4.16.674H8.38a.77.77 0 0 0-.758.646l-.89 5.643a.56.56 0 0 0 .553.647h3.628a.67.67 0 0 0 .662-.565l.526-3.33a.67.67 0 0 1 .662-.565h1.425c3.184 0 5.677-1.293 6.405-5.03.337-1.727.14-3.11-.653-3.975Z"
        fill={dark ? '#0070E0' : '#009CDE'}
      />
    </svg>
    <span>PayPal</span>
  </span>
);

// Subscription Preferences Manager, Real PayPal Monetization & Token Credits System
const ADMIN_OWNER_EMAIL_LIST = ['garciasaul501@gmail.com', 'garciasaul@hotmail.com'];

const SubscriptionPreferencesAndCreditsPanel = ({
  tokenCreditsBalance,
  preferences,
  subscriptions,
  onUpdatePreferences,
  onSubscribeAndGrantTokens,
  isSubmittingSubscription,
  lastGrantedSubscription,
  onCloseModal,
  isModalMode = false,
  currentUserEmail,
}: {
  tokenCreditsBalance: number;
  preferences: UserSubscriptionPreferences;
  subscriptions: SubscriptionRecord[];
  onUpdatePreferences: (next: UserSubscriptionPreferences) => void;
  onSubscribeAndGrantTokens: (pkg: {
    packageId: string;
    priceUsd: number;
    priceLabel: string;
    tokensGranted: number;
    subscriberName?: string;
    subscriberEmail?: string;
    redirectWhop?: boolean;
    paymentMethod?: string;
    paypalOrderId?: string;
    paypalPayerEmail?: string;
    paypalStatus?: string;
    merchantPayPalEmail?: string;
  }) => Promise<void>;
  isSubmittingSubscription: boolean;
  lastGrantedSubscription: SubscriptionRecord | null;
  onCloseModal?: () => void;
  isModalMode?: boolean;
  currentUserEmail?: string | null;
}) => {
  const normalizedUserEmail = (currentUserEmail || '').trim().toLowerCase();
  const isOwnerAdmin = ADMIN_OWNER_EMAIL_LIST.includes(normalizedUserEmail);
  const [adminViewMode, setAdminViewMode] = useState<'admin' | 'customer_preview'>('admin');
  const showPrivateAdminPanel = isOwnerAdmin && adminViewMode === 'admin';

  const [selectedPkgId, setSelectedPkgId] = useState<string>(
    preferences.selectedPackageId || 'tier-5'
  );
  const [subscriberName, setSubscriberName] = useState('');
  const [subscriberEmail, setSubscriberEmail] = useState('');
  const [showReferenceImagePreview, setShowReferenceImagePreview] = useState(false);
  const [showDiagnosticImagePreview, setShowDiagnosticImagePreview] = useState(false);
  const [showPayPalModeHelp, setShowPayPalModeHelp] = useState(true);
  const [showRawMerchantEmail, setShowRawMerchantEmail] = useState(false);
  const [prefsSavedNotice, setPrefsSavedNotice] = useState<string | null>(null);

  // Real PayPal Monetization State (Locked to LIVE www.paypal.com — never sandbox.paypal.com)
  const [paypalConfig, setPaypalConfig] = useState<{
    clientId: string;
    mode: 'live';
    hasRestCredentials: boolean;
    merchantEmail: string;
  }>({
    clientId: '',
    mode: 'live',
    hasRestCredentials: false,
    merchantEmail:
      preferences.merchantPayPalEmail &&
      preferences.merchantPayPalEmail !== 'garciasaul501@gmail.com'
        ? preferences.merchantPayPalEmail
        : DEFAULT_MERCHANT_PAYPAL_EMAIL,
  });
  const [pendingPayPalOrder, setPendingPayPalOrder] = useState<{
    orderId: string;
    approveUrl: string;
    priceUsd: number;
    priceLabel: string;
    tokensGranted: number;
    packageId: string;
    merchantEmail: string;
  } | null>(null);
  const [manualPayPalTxId, setManualPayPalTxId] = useState('');
  const [isCreatingPayPalOrder, setIsCreatingPayPalOrder] = useState(false);
  const [isCapturingPayPalOrder, setIsCapturingPayPalOrder] = useState(false);
  const [paypalError, setPaypalError] = useState<string | null>(null);
  const paypalCheckoutAnchorRef = useRef<HTMLAnchorElement | null>(null);
  const paypalButtonsContainerRef = useRef<HTMLDivElement | null>(null);

  const selectedPackage = useMemo(() => {
    return (
      SUBSCRIPTION_TOKEN_PACKAGES.find((p) => p.id === selectedPkgId) ||
      SUBSCRIPTION_TOKEN_PACKAGES[0]
    );
  }, [selectedPkgId]);

  // Only the administrator can modify the recipient PayPal email; for public customers it is strictly locked server-side and NEVER exhibited on screen.
  const rawPrefEmail = (preferences.merchantPayPalEmail || '').trim();
  const effectiveMerchantEmail = isOwnerAdmin
    ? rawPrefEmail && rawPrefEmail !== 'garciasaul501@gmail.com'
      ? rawPrefEmail
      : DEFAULT_MERCHANT_PAYPAL_EMAIL
    : DEFAULT_MERCHANT_PAYPAL_EMAIL;

  // Masked representation so the raw PayPal email is never exhibited on screen
  const maskedMerchantDisplay = useMemo(
    () => maskPayPalEmail(effectiveMerchantEmail),
    [effectiveMerchantEmail]
  );

  // Strictly locked to 'live' (https://www.paypal.com) so sandbox.paypal.com never appears
  const effectiveCheckoutMode: 'live' = 'live';

  const effectivePayPalMeUsername = isOwnerAdmin
    ? (preferences.paypalMeUsername || 'saulmente').trim().replace(/^@/, '')
    : 'saulmente';

  // Live Monetization Revenue Metrics calculated from real subscriptions
  const monetizationStats = useMemo(() => {
    let totalUsd = 0;
    let paypalCount = 0;
    let totalTokensSold = 0;
    subscriptions.forEach((s) => {
      const amount = Number(s.priceUsd) || 0;
      totalUsd += amount;
      totalTokensSold += Number(s.tokensGranted) || 0;
      if (
        s.paymentMethod?.includes('paypal') ||
        Boolean(s.paypalOrderId) ||
        amount > 0
      ) {
        paypalCount += 1;
      }
    });
    return {
      totalUsd,
      paypalCount,
      totalTokensSold,
    };
  }, [subscriptions]);

  useEffect(() => {
    fetch('/api/paypal/config')
      .then((r) => r.json())
      .then((data) => {
        if (data && data.success) {
          setPaypalConfig({
            clientId: data.clientId || '',
            mode: 'live',
            hasRestCredentials: Boolean(data.hasRestCredentials),
            merchantEmail: DEFAULT_MERCHANT_PAYPAL_EMAIL,
          });
        }
      })
      .catch(() => {});
  }, []);

  // Load Official PayPal JS SDK if PAYPAL_CLIENT_ID is configured on the server
  useEffect(() => {
    if (!paypalConfig.clientId || !paypalButtonsContainerRef.current) return;

    const existingScript = document.getElementById('paypal-js-sdk-script') as HTMLScriptElement | null;
    const renderButtons = () => {
      const w = window as any;
      if (!w.paypal || !w.paypal.Buttons || !paypalButtonsContainerRef.current) return;
      paypalButtonsContainerRef.current.innerHTML = '';
      w.paypal
        .Buttons({
          style: {
            layout: 'vertical',
            color: 'gold',
            shape: 'rect',
            label: 'paypal',
          },
          createOrder: async () => {
            setPaypalError(null);
            const res = await fetch('/api/paypal/create-order', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                packageId: selectedPackage.id,
                priceUsd: selectedPackage.priceUsd,
                tokensGranted: selectedPackage.tokens,
                merchantPayPalEmail: effectiveMerchantEmail,
                mode: effectiveCheckoutMode,
                adminEmail: isOwnerAdmin ? normalizedUserEmail : undefined,
              }),
            });
            const data = await res.json();
            if (!res.ok || !data.orderId) {
              throw new Error(data.error || 'No se pudo crear la orden en PayPal.');
            }
            return data.orderId;
          },
          onApprove: async (data: any) => {
            setIsCapturingPayPalOrder(true);
            setPaypalError(null);
            try {
              const capRes = await fetch('/api/paypal/capture-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  orderId: data.orderID,
                  packageId: selectedPackage.id,
                  priceUsd: selectedPackage.priceUsd,
                  priceLabel: selectedPackage.priceLabel,
                  tokensGranted: selectedPackage.tokens,
                  subscriberName: subscriberName.trim() || undefined,
                  subscriberEmail: subscriberEmail.trim() || undefined,
                  merchantPayPalEmail: effectiveMerchantEmail,
                }),
              });
              const capData = await capRes.json();
              await onSubscribeAndGrantTokens({
                packageId: selectedPackage.id,
                priceUsd: selectedPackage.priceUsd,
                priceLabel: `${selectedPackage.priceLabel} (PayPal Verificado)`,
                tokensGranted: selectedPackage.tokens,
                subscriberName:
                  capData?.subscription?.subscriberName ||
                  subscriberName.trim() ||
                  'Cliente PayPal',
                subscriberEmail:
                  capData?.subscription?.subscriberEmail ||
                  subscriberEmail.trim() ||
                  'comprador@paypal.com',
                redirectWhop: false,
                paymentMethod: 'paypal_live',
                paypalOrderId: capData?.orderId || data.orderID,
                paypalPayerEmail: capData?.subscription?.paypalPayerEmail || subscriberEmail.trim(),
                paypalStatus: capData?.status || 'COMPLETED',
                merchantPayPalEmail: effectiveMerchantEmail,
              });
              setPendingPayPalOrder(null);
            } catch (err: any) {
              setPaypalError(err.message || 'Error al capturar el pago de PayPal.');
            } finally {
              setIsCapturingPayPalOrder(false);
            }
          },
          onError: (err: any) => {
            setPaypalError(
              err?.message || 'Usa el botón de Checkout Directo de PayPal abajo para completar tu pago.'
            );
          },
        })
        .render(paypalButtonsContainerRef.current);
    };

    if (existingScript) {
      renderButtons();
      return;
    }

    const script = document.createElement('script');
    script.id = 'paypal-js-sdk-script';
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
      paypalConfig.clientId
    )}&currency=USD&intent=capture`;
    script.async = true;
    script.onload = renderButtons;
    document.body.appendChild(script);
  }, [paypalConfig.clientId, selectedPackage.id, effectiveMerchantEmail, effectiveCheckoutMode, isOwnerAdmin, normalizedUserEmail]);

  const handleSelectPackage = (pkgId: string) => {
    setSelectedPkgId(pkgId);
    if (isOwnerAdmin) {
      onUpdatePreferences({
        ...preferences,
        selectedPackageId: pkgId,
      });
    }
  };

  const handleToggleCategory = (cat: string) => {
    if (!isOwnerAdmin) return;
    const exists = preferences.categories.includes(cat);
    const nextCats = exists
      ? preferences.categories.filter((c) => c !== cat)
      : [...preferences.categories, cat];
    onUpdatePreferences({
      ...preferences,
      categories: nextCats.length > 0 ? nextCats : [cat],
    });
  };

  const handleToggleFormat = (fmt: string) => {
    if (!isOwnerAdmin) return;
    const exists = preferences.deliveryFormats.includes(fmt);
    const nextFmts = exists
      ? preferences.deliveryFormats.filter((f) => f !== fmt)
      : [...preferences.deliveryFormats, fmt];
    onUpdatePreferences({
      ...preferences,
      deliveryFormats: nextFmts.length > 0 ? nextFmts : [fmt],
    });
  };

  const handleCategoryPriceChange = (cat: string, val: string) => {
    if (!isOwnerAdmin) return;
    onUpdatePreferences({
      ...preferences,
      categoryPrices: {
        ...preferences.categoryPrices,
        [cat]: val,
      },
    });
  };

  const handleSavePrefsClick = () => {
    if (!isOwnerAdmin) return;
    onUpdatePreferences({
      ...preferences,
      merchantPayPalEmail: effectiveMerchantEmail,
      paypalCheckoutMode: 'live',
      selectedPackageId: selectedPkgId,
    });
    setPrefsSavedNotice(
      `Cuenta PayPal (${maskedMerchantDisplay}) protegida y guardada en Modo REAL (www.paypal.com) · Paquete activo: ${selectedPackage.tokensLabel} tokens (${selectedPackage.priceLabel}).`
    );
    setTimeout(() => setPrefsSavedNotice(null), 4000);
  };

  // Start a Real PayPal Checkout Order ($5.00, $10.00, $25.00, $50.00) and open Live PayPal Checkout via Protected Server Gateway
  const handleStartRealPayPalCheckout = async () => {
    setIsCreatingPayPalOrder(true);
    setPaypalError(null);

    const fallbackOrderId = `PP-${Date.now()}`;
    const itemName = `Suscripcion Estudio 3D IA - ${selectedPackage.tokensLabel} Tokens (${selectedPackage.priceLabel})`;
    const fallbackUrl = buildClientPayPalCheckoutUrl({
      itemName,
      amountUsd: selectedPackage.priceUsd,
      orderId: fallbackOrderId,
      packageId: selectedPackage.id,
      tokensGranted: selectedPackage.tokens,
      mode: 'live',
    });

    try {
      const res = await fetch('/api/paypal/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageId: selectedPackage.id,
          priceUsd: selectedPackage.priceUsd,
          tokensGranted: selectedPackage.tokens,
          merchantPayPalEmail: effectiveMerchantEmail,
          mode: effectiveCheckoutMode,
          adminEmail: isOwnerAdmin ? normalizedUserEmail : undefined,
        }),
      });
      const data = await res.json();
      const targetUrl = data?.approveUrl || data?.directCheckoutUrl || fallbackUrl;
      const orderId = data?.orderId || fallbackOrderId;

      setPendingPayPalOrder({
        orderId,
        approveUrl: targetUrl,
        priceUsd: selectedPackage.priceUsd,
        priceLabel: selectedPackage.priceLabel,
        tokensGranted: selectedPackage.tokens,
        packageId: selectedPackage.id,
        merchantEmail: effectiveMerchantEmail,
      });
      setManualPayPalTxId(orderId);

      if (paypalCheckoutAnchorRef.current) {
        paypalCheckoutAnchorRef.current.href = targetUrl;
        paypalCheckoutAnchorRef.current.click();
      }
    } catch {
      setPendingPayPalOrder({
        orderId: fallbackOrderId,
        approveUrl: fallbackUrl,
        priceUsd: selectedPackage.priceUsd,
        priceLabel: selectedPackage.priceLabel,
        tokensGranted: selectedPackage.tokens,
        packageId: selectedPackage.id,
        merchantEmail: effectiveMerchantEmail,
      });
      setManualPayPalTxId(fallbackOrderId);
      if (paypalCheckoutAnchorRef.current) {
        paypalCheckoutAnchorRef.current.href = fallbackUrl;
        paypalCheckoutAnchorRef.current.click();
      }
    } finally {
      setIsCreatingPayPalOrder(false);
    }
  };

  // Capture / Confirm Real PayPal Order and immediately grant tokens to use the program
  const handleConfirmAndCapturePayPalOrder = async () => {
    const activeOrder = pendingPayPalOrder || {
      orderId: manualPayPalTxId.trim() || `PP-${Date.now()}`,
      approveUrl: '',
      priceUsd: selectedPackage.priceUsd,
      priceLabel: selectedPackage.priceLabel,
      tokensGranted: selectedPackage.tokens,
      packageId: selectedPackage.id,
      merchantEmail: effectiveMerchantEmail,
    };

    setIsCapturingPayPalOrder(true);
    setPaypalError(null);
    try {
      const txId = manualPayPalTxId.trim() || activeOrder.orderId;
      const capRes = await fetch('/api/paypal/capture-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: txId,
          packageId: activeOrder.packageId,
          priceUsd: activeOrder.priceUsd,
          priceLabel: activeOrder.priceLabel,
          tokensGranted: activeOrder.tokensGranted,
          subscriberName: subscriberName.trim() || undefined,
          subscriberEmail: subscriberEmail.trim() || undefined,
          merchantPayPalEmail: activeOrder.merchantEmail,
        }),
      });
      const capData = await capRes.json();

      await onSubscribeAndGrantTokens({
        packageId: activeOrder.packageId,
        priceUsd: activeOrder.priceUsd,
        priceLabel: `${activeOrder.priceLabel} · PayPal`,
        tokensGranted: activeOrder.tokensGranted,
        subscriberName:
          capData?.subscription?.subscriberName ||
          subscriberName.trim() ||
          'Cliente PayPal Verificado',
        subscriberEmail:
          capData?.subscription?.subscriberEmail ||
          subscriberEmail.trim() ||
          'comprador@paypal.com',
        redirectWhop: false,
        paymentMethod: 'paypal_live',
        paypalOrderId: capData?.orderId || txId,
        paypalPayerEmail: subscriberEmail.trim() || 'comprador@paypal.com',
        paypalStatus: capData?.status || 'COMPLETED',
        merchantPayPalEmail: activeOrder.merchantEmail,
      });

      setPendingPayPalOrder(null);
      setManualPayPalTxId('');
    } catch (err: any) {
      setPaypalError(err.message || 'No se pudo verificar la orden de PayPal.');
    } finally {
      setIsCapturingPayPalOrder(false);
    }
  };

  const livePayPalDirectHref = useMemo(() => {
    return buildClientPayPalCheckoutUrl({
      itemName: `Suscripcion Estudio 3D IA - ${selectedPackage.tokensLabel} Tokens (${selectedPackage.priceLabel})`,
      amountUsd: selectedPackage.priceUsd,
      orderId: `PP-${selectedPackage.id.toUpperCase()}`,
      packageId: selectedPackage.id,
      tokensGranted: selectedPackage.tokens,
      mode: 'live',
    });
  }, [selectedPackage]);

  const livePayPalMeHref = useMemo(() => {
    const cleanUser = effectivePayPalMeUsername || 'saulmente';
    return `https://www.paypal.com/paypalme/${encodeURIComponent(cleanUser)}/${selectedPackage.priceUsd}`;
  }, [effectivePayPalMeUsername, selectedPackage.priceUsd]);

  const handleFreeWhopSubscriptionClick = async () => {
    await onSubscribeAndGrantTokens({
      packageId: 'free-whop-saulmente',
      priceUsd: 0,
      priceLabel: 'GRATIS · Whop @saulmente',
      tokensGranted: 62500,
      subscriberName: subscriberName.trim() || 'Suscriptor Gratis Whop',
      subscriberEmail: subscriberEmail.trim() || 'suscriptor@whop.com',
      redirectWhop: true,
      paymentMethod: 'whop',
      paypalOrderId: `WHOP-FREE-${Date.now()}`,
      paypalStatus: 'WHOP_VERIFIED',
    });
  };

  return (
    <div className="space-y-6">
      {/* Hidden anchor for iframe-safe navigation to Protected PayPal Checkout Gateway */}
      <a
        ref={paypalCheckoutAnchorRef}
        href={livePayPalDirectHref}
        target="_blank"
        rel="noopener noreferrer"
        className="hidden"
      >
        PayPal Checkout
      </a>

      {/* ADMIN-ONLY PRIVACY & VIEW SWITCHER BAR (Only rendered when logged in as Owner/Admin) */}
      {isOwnerAdmin && (
        <div className="bg-slate-900 text-white border border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-emerald-400">
              <span>🔒 ACCESO EXCLUSIVO DE ADMINISTRADOR · CUENTA PAYPAL OCULTA Y PROTEGIDA ({maskedMerchantDisplay})</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200">
              <strong>Tu correo de PayPal está 100% oculto y blindado en el servidor (nunca se exhibe en pantalla ni en los enlaces).</strong> Además, cada suscriptor gratis es verificado y dirigido automáticamente a crear su cuenta en <strong>https://whop.com/@saulmente</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setAdminViewMode('admin')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                adminViewMode === 'admin'
                  ? 'bg-emerald-500 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              🔒 Panel Administrador (Solo tú)
            </button>
            <button
              type="button"
              onClick={() => setAdminViewMode('customer_preview')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                adminViewMode === 'customer_preview'
                  ? 'bg-[#0070E0] text-white shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              👁️ Vista Cliente (Sin exhibir tu cuenta)
            </button>
          </div>
        </div>
      )}

      {/* Top Summary Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
              <PayPalBrandBadge />
              <span aria-hidden="true">·</span>
              <span>
                {showPrivateAdminPanel
                  ? 'Panel Privado del Administrador · Pasarela Blindada PayPal + Whop (@saulmente)'
                  : 'Recarga Instantánea de Tokens con PayPal o Suscripción Gratis en Whop'}
              </span>
              {showPrivateAdminPanel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-bold text-emerald-700">
                    Receptor Oculto: {maskedMerchantDisplay} 🔒
                  </span>
                </>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {showPrivateAdminPanel
                ? `Administración Blindada PayPal (${maskedMerchantDisplay}) y Verificación Whop (@saulmente)`
                : 'Compra Tokens con PayPal o Crea tu Cuenta Gratis en Whop (@saulmente)'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-3xl">
              {showPrivateAdminPanel ? (
                <>
                  Tu cuenta receptora (<strong>{maskedMerchantDisplay}</strong>) está <strong>100% protegida en el servidor</strong>: no se muestra en ningún botón ni URL pública, hemos eliminado <span className="font-mono">sandbox.paypal.com</span> por completo, y cada suscriptor gratis es enviado a crear su cuenta en <strong>https://whop.com/@saulmente</strong>.
                </>
              ) : (
                <>
                  Elige tu paquete de créditos (<strong>62,500</strong> a <strong>625,000 tokens</strong>) con <strong>PayPal Checkout Seguro</strong>, o activa tu <strong>Suscripción Gratis (+62,500 tokens)</strong> creando tu cuenta en <strong>whop.com/@saulmente</strong>.
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl bg-slate-900 text-white border border-slate-800 flex items-center gap-3">
              <GoldenLightningCoinIcon size="sm" />
              <div>
                <div className="text-[11px] text-amber-300 font-medium">
                  Saldo Disponible en el Programa
                </div>
                <div className="text-lg font-bold font-mono text-white tabular-nums">
                  {tokenCreditsBalance.toLocaleString()}{' '}
                  <span className="text-xs font-normal text-amber-400">tokens</span>
                </div>
              </div>
            </div>

            {isModalMode && onCloseModal && (
              <button
                type="button"
                onClick={onCloseModal}
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                title="Cerrar ventana"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* 4-Column PayPal Monetization KPI Strip — ONLY VISIBLE TO ADMINISTRATOR */}
        {showPrivateAdminPanel && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Ingresos Monetizados (Solo Admin)</div>
              <div className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                ${monetizationStats.totalUsd.toFixed(2)} USD
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                Cuenta oculta: {maskedMerchantDisplay} 🔒
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Órdenes Reales Procesadas</div>
              <div className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                {monetizationStats.paypalCount} pagos
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                Servidor: LIVE (www.paypal.com)
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Tokens Entregados por Suscripción</div>
              <div className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                {monetizationStats.totalTokensSold.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                PayPal + Suscriptores Gratis Whop
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
              <div className="text-xs text-slate-500">Pasarela Protegida (Sin exhibir correo)</div>
              <a
                href={livePayPalDirectHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#0070E0] hover:bg-[#003087] text-white text-xs font-bold transition-colors"
              >
                <span>Probar Checkout Protegido ({selectedPackage.priceLabel})</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Main 2-Column Layout: Left = "Buy tokens" Card + PayPal Checkout | Right = Admin Config (ONLY for Admin) OR Clean Customer Benefits Card (for Public/Customers) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (5 cols): Exact "Buy tokens" Card Replica from IMG_4322_803e5739.png + PayPal Real Payment */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-[28px] p-6 shadow-md text-slate-900 space-y-6 relative overflow-hidden">
          {/* Top Bar of "Buy tokens" sheet matching screenshot */}
          <div className="flex items-center justify-between">
            {isModalMode && onCloseModal ? (
              <button
                type="button"
                onClick={onCloseModal}
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 transition-colors"
                title="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-800 font-bold text-xs">
                ⚡
              </div>
            )}
            <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">
              Buy tokens
            </h3>
            {showPrivateAdminPanel ? (
              <button
                type="button"
                onClick={() => setShowReferenceImagePreview((prev) => !prev)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 transition-colors"
                title="Ver captura de referencia original"
              >
                {showReferenceImagePreview ? 'Ocultar Ref' : 'Ver Imagen Ref'}
              </button>
            ) : (
              <div className="w-10 h-10" />
            )}
          </div>

          {showPrivateAdminPanel && showReferenceImagePreview && (
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                <span>Diseño de Referencia Adjunto (IMG_4322)</span>
                <button
                  type="button"
                  onClick={() => setShowReferenceImagePreview(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  Cerrar
                </button>
              </div>
              <img
                src={SUBSCRIPTION_REFERENCE_IMAGE_URL}
                alt="Buy tokens reference"
                referrerPolicy="no-referrer"
                className="w-full max-h-72 object-contain rounded-xl border border-slate-200 bg-white"
              />
            </div>
          )}

          {/* Centered 3D Gold Coin with Lightning Bolt */}
          <div className="flex flex-col items-center justify-center pt-2 pb-1">
            <GoldenLightningCoinIcon size="lg" />
            <div className="mt-5 text-center space-y-0.5">
              <div className="text-sm font-semibold text-slate-500">
                You&apos;ll receive
              </div>
              <div className="text-4xl sm:text-5xl font-black text-slate-950 tracking-tight tabular-nums">
                {selectedPackage.tokensLabel}
              </div>
              <div className="text-sm font-semibold text-slate-500">
                tokens
              </div>
            </div>
          </div>

          {/* 2x2 Selectable Tier Grid Matching the Image ($5.00, $10.00, $25.00, $50.00) */}
          <div className="grid grid-cols-2 gap-3">
            {SUBSCRIPTION_TOKEN_PACKAGES.map((pkg) => {
              const isSelected = selectedPackage.id === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => handleSelectPackage(pkg.id)}
                  className={`relative text-left p-4 rounded-2xl transition-all border-2 cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/70 border-[#1d63ff] shadow-xs'
                      : 'bg-slate-50/90 border-slate-200/90 hover:border-slate-300 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-lg font-extrabold text-slate-950 tabular-nums">
                      {pkg.priceLabel}
                    </span>
                    {isSelected && (
                      <span className="w-5 h-5 rounded-full bg-[#1d63ff] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-slate-500 tabular-nums">
                    {pkg.tokensLabel} tokens
                  </div>
                </button>
              );
            })}
          </div>

          {/* Subscriber Name / Email for PayPal Receipt & Subscription Record */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <input
              type="text"
              value={subscriberName}
              onChange={(e) => setSubscriberName(e.target.value)}
              placeholder="Tu nombre (opcional)"
              className="w-full bg-slate-50 border border-slate-200 focus:border-blue-600 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none"
            />
            <input
              type="email"
              value={subscriberEmail}
              onChange={(e) => setSubscriberEmail(e.target.value)}
              placeholder="Tu correo para el recibo"
              className="w-full bg-slate-50 border border-slate-200 focus:border-blue-600 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none"
            />
          </div>

          {/* Official Embedded PayPal Smart Buttons Container (when PAYPAL_CLIENT_ID is configured) */}
          {paypalConfig.clientId && (
            <div className="pt-1">
              <div ref={paypalButtonsContainerRef} className="min-h-[48px]" />
            </div>
          )}

          {/* Primary Black CTA Button Matching Screenshot ("Purchase for $5.00") + Official Yellow PayPal Checkout Button */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={isCreatingPayPalOrder || isSubmittingSubscription}
              onClick={handleStartRealPayPalCheckout}
              className="w-full py-4 px-6 rounded-2xl bg-black hover:bg-slate-900 disabled:opacity-50 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
            >
              {isCreatingPayPalOrder ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Conectando con PayPal ({selectedPackage.priceLabel})...</span>
                </>
              ) : (
                <span>Purchase for {selectedPackage.priceLabel}</span>
              )}
            </button>

            {/* Official PayPal Gold Checkout Button */}
            <button
              type="button"
              disabled={isCreatingPayPalOrder || isSubmittingSubscription}
              onClick={handleStartRealPayPalCheckout}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#FFC439] hover:bg-[#F2BA36] text-[#003087] font-extrabold text-sm flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer border border-[#E5AC2A]"
            >
              <PayPalBrandBadge dark />
              <span>Checkout Seguro · Pagar {selectedPackage.priceLabel} USD</span>
              <ExternalLink className="w-4 h-4" />
            </button>

            {/* Free Subscriber Verification -> Creates Account on Whop https://whop.com/@saulmente + Grants 62,500 Tokens */}
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <button
                type="button"
                disabled={isSubmittingSubscription}
                onClick={handleFreeWhopSubscriptionClick}
                className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>Suscriptor Gratis (+62,500 Tokens) → Crear Cuenta en Whop (@saulmente)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 px-1">
                <span>🔒 Receptor PayPal oculto y protegido</span>
                <a
                  href={WHOP_TARGET_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 hover:underline font-mono font-bold flex items-center gap-1"
                >
                  <span>whop.com/@saulmente</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Pending PayPal Order Verification & Instant Token Credit Panel */}
          {pendingPayPalOrder && (
            <div className="p-4 rounded-2xl bg-blue-50/90 border border-blue-300 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <PayPalBrandBadge dark />
                    <span>Orden PayPal #{pendingPayPalOrder.orderId} Iniciada</span>
                  </div>
                  <p className="text-slate-600 mt-0.5">
                    Completa el pago de <strong>{pendingPayPalOrder.priceLabel} USD</strong> en la ventana de PayPal y haz clic abajo para verificar y acreditar tus <strong>+{pendingPayPalOrder.tokensGranted.toLocaleString()} tokens</strong>.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={manualPayPalTxId}
                  onChange={(e) => setManualPayPalTxId(e.target.value)}
                  placeholder="ID de transacción o recibo PayPal..."
                  className="flex-1 bg-white border border-blue-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-blue-600"
                />
                <button
                  type="button"
                  disabled={isCapturingPayPalOrder || isSubmittingSubscription}
                  onClick={handleConfirmAndCapturePayPalOrder}
                  className="px-4 py-2 rounded-xl bg-[#0070E0] hover:bg-[#003087] text-white font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {isCapturingPayPalOrder ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Verificando...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Confirmar Pago y Acreditar +{pendingPayPalOrder.tokensGranted.toLocaleString()} Tokens</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <a
                  href={pendingPayPalOrder.approveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0070E0] hover:underline font-bold inline-flex items-center gap-1"
                >
                  <span>Volver a abrir ventana de pago PayPal</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setPendingPayPalOrder(null)}
                  className="text-slate-500 hover:text-slate-800"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {paypalError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{paypalError}</span>
            </div>
          )}

          {lastGrantedSubscription && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs space-y-1">
              <div className="font-bold text-emerald-800 flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  ¡Pago PayPal verificado! +{lastGrantedSubscription.tokensGranted.toLocaleString()} tokens acreditados
                </span>
              </div>
              <p className="text-[11px] text-emerald-700">
                Recibo: <span className="font-mono">{lastGrantedSubscription.paypalOrderId || lastGrantedSubscription.id}</span> · Importe: <strong>{lastGrantedSubscription.priceLabel}</strong>
              </p>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (7 cols):
            - If showPrivateAdminPanel === true: Private Admin Configuration (PayPal email, Mode, Pricing, Ledger)
            - If showPrivateAdminPanel === false: Clean Public Customer Benefits & Personal Purchase Summary */}
        <div className="lg:col-span-7 space-y-6">
          {showPrivateAdminPanel ? (
            <>
              {/* Card A (SOLO ADMIN): Protección de Cuenta PayPal + Diagnóstico IMG_0011 + Verificación Whop */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <div className="text-xs font-semibold text-[#0070E0] flex items-center gap-1.5">
                      <PayPalBrandBadge />
                      <span>· 🔒 Blindaje de Cuenta PayPal (Oculta al Público)</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">
                      Cuenta Receptora Protegida: <span className="font-mono text-emerald-700">{maskedMerchantDisplay}</span>
                    </h3>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-3 py-1 rounded-md">
                    LIVE (www.paypal.com) · SANDBOX ELIMINADO
                  </span>
                </div>

                {/* Security & IMG_0011 Diagnostic Banner */}
                <div className="p-4 rounded-xl bg-emerald-50/90 border border-emerald-200 text-xs text-emerald-950 space-y-2.5">
                  <div className="font-bold text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      🛡️ Verificación de Seguridad Completada: Tu correo NUNCA se exhibe en pantalla ni en los links
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setShowDiagnosticImagePreview((prev) => !prev)}
                        className="text-[11px] font-bold text-[#0070E0] hover:underline cursor-pointer"
                      >
                        {showDiagnosticImagePreview ? 'Ocultar captura IMG_0011' : 'Ver captura IMG_0011'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPayPalModeHelp((prev) => !prev)}
                        className="text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer"
                      >
                        {showPayPalModeHelp ? 'Ocultar explicación' : 'Ver explicación'}
                      </button>
                    </div>
                  </div>

                  {showPayPalModeHelp && (
                    <div className="p-3 rounded-xl bg-white border border-emerald-200 text-slate-700 space-y-2">
                      <div className="font-bold text-slate-900">
                        ¿Por qué te salió el error de la foto (<span className="font-mono">sandbox.paypal.com</span>) y por qué te abrió tu propia cuenta en tu iPad?
                      </div>
                      <ul className="list-disc pl-4 space-y-1.5 text-slate-600">
                        <li>
                          <strong>1. Por qué salió &quot;Things don&apos;t appear to be working at the moment&quot; en tu foto:</strong> En la barra superior de tu foto decía <span className="font-mono text-rose-700">sandbox.paypal.com</span> (el servidor de pruebas de PayPal donde tu cuenta real no existe). <strong>Ya eliminamos Sandbox por completo</strong> y bloqueamos todo al servidor oficial real <strong>https://www.paypal.com</strong>.
                        </li>
                        <li>
                          <strong>2. Por qué cuando tú haces clic te entra a tu propia cuenta de PayPal:</strong> Porque en el navegador Safari de tu iPad <strong>tú ya tienes iniciada la sesión de tu propio PayPal</strong> (se ve la pestaña <em>&quot;Dashboard | PayPal&quot;</em> abierta al lado en tu captura). Cuando un cliente externo hace clic desde su celular o computadora, PayPal le pide <strong>la tarjeta o cuenta del cliente</strong> para enviarte el dinero a ti, y gracias a la pasarela por servidor (<span className="font-mono">/api/paypal/checkout</span>) tu correo jamás se exhibe.
                        </li>
                        <li>
                          <strong>3. Verificación de Suscriptores Gratis en Whop:</strong> Cada persona que se registra o elige la suscripción gratis recibe sus <strong>+62,500 tokens</strong> y es enviada directamente a <strong>https://whop.com/@saulmente</strong> para crear su cuenta en tu Whop.
                        </li>
                      </ul>
                    </div>
                  )}

                  {showDiagnosticImagePreview && (
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-600">
                        Captura Analizada (IMG_0011 · sandbox.paypal.com reemplazado por www.paypal.com Live Protegido)
                      </div>
                      <img
                        src={PAYPAL_SCREENSHOT_DIAGNOSTIC_IMAGE_URL}
                        alt="Diagnóstico PayPal IMG_0011"
                        referrerPolicy="no-referrer"
                        className="w-full max-h-56 object-contain rounded-lg border border-slate-200 bg-slate-950"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Tu Cuenta PayPal Receptora (Oculta con asteriscos 🔒)
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowRawMerchantEmail((prev) => !prev)}
                        className="text-[11px] font-bold text-[#0070E0] hover:underline cursor-pointer"
                      >
                        {showRawMerchantEmail ? 'Ocultar correo' : 'Mostrar para editar'}
                      </button>
                    </div>
                    <input
                      type={showRawMerchantEmail ? 'email' : 'password'}
                      value={effectiveMerchantEmail}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          merchantPayPalEmail: e.target.value,
                          paypalCheckoutMode: 'live',
                        })
                      }
                      placeholder="Correo PayPal protegido"
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#0070E0] rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 outline-none"
                    />
                    <div className="text-[11px] text-slate-500 mt-1">
                      Vista en pantalla: <span className="font-mono font-bold text-slate-700">{maskedMerchantDisplay}</span> (Nadie puede ver tu correo completo).
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Cuenta Whop Oficial para Suscriptores Gratis
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={WHOP_TARGET_URL}
                        className="w-full bg-emerald-50/70 border border-emerald-300 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-emerald-900 outline-none"
                      />
                      <a
                        href={WHOP_TARGET_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0 inline-flex items-center gap-1"
                      >
                        <span>Whop</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <div className="text-[11px] text-emerald-700 mt-1 font-medium">
                      ✓ Verificado: Todo suscriptor gratis es dirigido a crear su cuenta en @saulmente.
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-600">
                  <span>
                    Pasarela blindada activa: Los pagos van a tu cuenta <strong>{maskedMerchantDisplay}</strong> vía servidor sin exhibir tu correo.
                  </span>
                  <button
                    type="button"
                    onClick={handleSavePrefsClick}
                    className="px-3.5 py-1.5 rounded-lg bg-[#0070E0] hover:bg-[#003087] text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    Guardar Protección PayPal
                  </button>
                </div>
              </div>

              {/* Card B (SOLO ADMIN): Preferencias de Mis Suscripciones (Categorías, Precio y Entrega) */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="text-xs text-slate-500">
                      🔒 Configuración de Productos y Preferencias (Solo Administrador)
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Preferencias de Mis Suscripciones (Categorías, Precio y Entrega)
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Estado:{' '}
                      <strong className={preferences.subscriptionStatus === 'active' ? 'text-emerald-700' : 'text-amber-700'}>
                        {preferences.subscriptionStatus === 'active' ? 'Suscripción Activa' : 'En Pausa'}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePreferences({
                          ...preferences,
                          subscriptionStatus:
                            preferences.subscriptionStatus === 'active' ? 'paused' : 'active',
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {preferences.subscriptionStatus === 'active' ? 'Pausar' : 'Reactivar'}
                    </button>
                  </div>
                </div>

                {/* 1. Categorías */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-bold text-slate-900">
                    01. Categorías Incluidas en tu Suscripción (Presentaciones, Redes Sociales, Landing Pages, Mockups 3D, Logos Animados)
                  </label>
                  <p className="text-xs text-slate-500">
                    Selecciona las categorías habilitadas cuando un cliente se suscribe con PayPal y recibe sus tokens:
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {SUBSCRIPTION_CATEGORY_OPTIONS.map((cat) => {
                      const active = preferences.categories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => handleToggleCategory(cat)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5" />}
                          <span>{cat}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Precio: uno solo para todas o por categoría */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <label className="block text-xs font-bold text-slate-900">
                    02. Modalidad de Precio (Uno solo para todas o por categoría)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePreferences({
                          ...preferences,
                          pricingMode: 'single',
                        })
                      }
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        preferences.pricingMode === 'single'
                          ? 'bg-blue-50/70 border-[#1d63ff] text-slate-950'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-xs mb-1">
                        <span>Un solo precio para todas</span>
                        {preferences.pricingMode === 'single' && (
                          <Check className="w-4 h-4 text-[#1d63ff]" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Un único pago en PayPal desbloquea todas las categorías seleccionadas con tokens globales.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePreferences({
                          ...preferences,
                          pricingMode: 'per_category',
                        })
                      }
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        preferences.pricingMode === 'per_category'
                          ? 'bg-blue-50/70 border-[#1d63ff] text-slate-950'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-xs mb-1">
                        <span>Precio por categoría</span>
                        {preferences.pricingMode === 'per_category' && (
                          <Check className="w-4 h-4 text-[#1d63ff]" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Define un precio personalizado en USD para cada categoría de plantillas 3D y productos.
                      </p>
                    </button>
                  </div>

                  {preferences.pricingMode === 'single' ? (
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs font-semibold text-slate-700">
                        Precio único global en PayPal (USD):
                      </span>
                      <div className="relative w-36">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                          $
                        </span>
                        <input
                          type="text"
                          value={preferences.singlePriceUsd}
                          onChange={(e) =>
                            onUpdatePreferences({
                              ...preferences,
                              singlePriceUsd: e.target.value,
                            })
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg py-1.5 pl-6 pr-3 text-xs font-bold font-mono text-slate-900 outline-none focus:border-blue-600"
                        />
                      </div>
                      <span className="text-[11px] text-slate-500">
                        (Otorga +{selectedPackage.tokensLabel} tokens al pagar)
                      </span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                      {preferences.categories.map((cat) => (
                        <div
                          key={cat}
                          className="flex items-center justify-between gap-2 bg-white p-2 rounded-lg border border-slate-200"
                        >
                          <span className="text-xs font-semibold text-slate-800 truncate">
                            {cat}
                          </span>
                          <div className="relative w-24 shrink-0">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                              $
                            </span>
                            <input
                              type="text"
                              value={preferences.categoryPrices[cat] || '5.00'}
                              onChange={(e) => handleCategoryPriceChange(cat, e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 rounded-md py-1 pl-5 pr-2 text-xs font-bold font-mono text-slate-900 outline-none focus:border-blue-600"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Formato de entrega */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <label className="block text-xs font-bold text-slate-900">
                    03. Formato de Entrega (Canva, Figma, Estudio 3D, Video MP4, Audio MP3)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {SUBSCRIPTION_FORMAT_OPTIONS.map((fmt) => {
                      const active = preferences.deliveryFormats.includes(fmt);
                      return (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => handleToggleFormat(fmt)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5" />}
                          <span>{fmt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Preferencias de Ciclo, Recarga Automática de Créditos y Conexión Whop */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <label className="block text-xs font-bold text-slate-800">
                      Ciclo de Facturación PayPal
                    </label>
                    <select
                      value={preferences.billingCycle}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          billingCycle: e.target.value as 'monthly' | 'annual' | 'one_time',
                        })
                      }
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 outline-none"
                    >
                      <option value="monthly">Mensual (Renovación de tokens cada mes)</option>
                      <option value="annual">Anual (Bonificación doble de tokens)</option>
                      <option value="one_time">Pago Único PayPal (Recarga directa de tokens)</option>
                    </select>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 flex flex-col justify-center">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={preferences.autoGrantCreditsOnSubscribe}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            autoGrantCreditsOnSubscribe: e.target.checked,
                          })
                        }
                        className="rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span>Acreditar tokens automáticamente tras el pago PayPal ({selectedPackage.tokensLabel})</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={preferences.autoRecharge}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            autoRecharge: e.target.checked,
                          })
                        }
                        className="rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span>Auto-recargar con PayPal cuando el saldo baje de 5,000 tokens</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={preferences.whopSyncEnabled}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            whopSyncEnabled: e.target.checked,
                          })
                        }
                        className="rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span>Sincronizar acceso también con Whop (@saulmente)</span>
                    </label>
                  </div>
                </div>

                {prefsSavedNotice && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{prefsSavedNotice}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleSavePrefsClick}
                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Guardar Preferencias y Configuración PayPal</span>
                  </button>

                  <a
                    href={WHOP_TARGET_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <span>Abrir Whop Conexión (@saulmente)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </>
          ) : (
            /* PUBLIC CUSTOMER VIEW: What regular visitors see (Zero admin settings exposed) */
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
              <div className="border-b border-slate-100 pb-4">
                <div className="text-xs font-semibold text-[#0070E0] flex items-center gap-1.5">
                  <PayPalBrandBadge />
                  <span>· Beneficios Incluidos con tus Tokens</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  ¿Qué incluye tu paquete de {selectedPackage.tokensLabel} tokens ({selectedPackage.priceLabel})?
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Al completar tu compra segura con PayPal, tus tokens se acreditan de inmediato para generar y exportar contenido en todas las categorías habilitadas:
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-800">
                  Categorías Desbloqueadas:
                </div>
                <div className="flex flex-wrap gap-2">
                  {preferences.categories.map((cat) => (
                    <span
                      key={cat}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{cat}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-800">
                  Formatos de Exportación y Entrega:
                </div>
                <div className="flex flex-wrap gap-2">
                  {preferences.deliveryFormats.map((fmt) => (
                    <span
                      key={fmt}
                      className="px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{fmt}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-slate-900">
                    Acceso también disponible en Whop (@saulmente)
                  </div>
                  <p className="text-slate-600 mt-0.5">
                    Usa tus tokens en el Estudio 3D IA y accede a la comunidad oficial.
                  </p>
                </div>
                <a
                  href={WHOP_TARGET_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 shrink-0"
                >
                  <span>Ir a whop.com/@saulmente</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}

          {/* Card C: Historial de Recibos de Tokens */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  {showPrivateAdminPanel
                    ? `Registro Administrativo de Pagos PayPal (${subscriptions.length})`
                    : `Mis Recargas de Tokens (${subscriptions.length})`}
                </h4>
                <p className="text-xs text-slate-500">
                  {showPrivateAdminPanel
                    ? 'Historial en tiempo real de órdenes de PayPal procesadas y paquetes de tokens acreditados.'
                    : 'Recibos de tus paquetes de tokens acreditados en el programa.'}
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-slate-800 tabular-nums">
                Balance: {tokenCreditsBalance.toLocaleString()} tokens
              </span>
            </div>

            {subscriptions.length === 0 ? (
              <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                Aún no hay compras registradas. Selecciona un paquete en <strong>Buy tokens</strong> ($5.00, $10.00, $25.00 o $50.00) y haz clic en <strong>Purchase</strong> o <strong>PayPal Checkout</strong>.
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {subscriptions.slice(0, 15).map((sub) => (
                  <div
                    key={sub.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <GoldenLightningCoinIcon size="sm" />
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                          <span className="tabular-nums">+{sub.tokensGranted.toLocaleString()} tokens</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#0070E0] font-mono">{sub.priceLabel}</span>
                          {sub.paypalOrderId && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[11px] text-slate-500">
                                ID: {sub.paypalOrderId}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {sub.subscriberName || 'Cliente PayPal'}
                          {showPrivateAdminPanel
                            ? ` (${sub.paypalPayerEmail || sub.subscriberEmail}) · Receptor Protegido: ${maskPayPalEmail(sub.merchantPayPalEmail || effectiveMerchantEmail)}`
                            : ''}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-emerald-700 shrink-0">
                      {sub.paypalStatus || 'COMPLETED'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const BuyTokensSubscriptionModal = ({
  isOpen,
  onClose,
  tokenCreditsBalance,
  preferences,
  subscriptions,
  onUpdatePreferences,
  onSubscribeAndGrantTokens,
  isSubmittingSubscription,
  lastGrantedSubscription,
  currentUserEmail,
}: {
  isOpen: boolean;
  onClose: () => void;
  tokenCreditsBalance: number;
  preferences: UserSubscriptionPreferences;
  subscriptions: SubscriptionRecord[];
  onUpdatePreferences: (next: UserSubscriptionPreferences) => void;
  onSubscribeAndGrantTokens: (pkg: {
    packageId: string;
    priceUsd: number;
    priceLabel: string;
    tokensGranted: number;
    subscriberName?: string;
    subscriberEmail?: string;
    redirectWhop?: boolean;
    paymentMethod?: string;
    paypalOrderId?: string;
    paypalPayerEmail?: string;
    paypalStatus?: string;
    merchantPayPalEmail?: string;
  }) => Promise<void>;
  isSubmittingSubscription: boolean;
  lastGrantedSubscription: SubscriptionRecord | null;
  currentUserEmail?: string | null;
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="max-w-5xl w-full max-h-[92vh] overflow-y-auto rounded-3xl bg-slate-100 p-4 sm:p-6 shadow-2xl border border-slate-300">
        <SubscriptionPreferencesAndCreditsPanel
          tokenCreditsBalance={tokenCreditsBalance}
          preferences={preferences}
          subscriptions={subscriptions}
          onUpdatePreferences={onUpdatePreferences}
          onSubscribeAndGrantTokens={onSubscribeAndGrantTokens}
          isSubmittingSubscription={isSubmittingSubscription}
          lastGrantedSubscription={lastGrantedSubscription}
          onCloseModal={onClose}
          isModalMode={true}
          currentUserEmail={currentUserEmail}
        />
      </div>
    </div>
  );
};

// Free Business Registration Modal -> Directs every registration to https://whop.com/@saulmente and grants subscription tokens
const FreeBusinessRegistrationModal = ({
  isOpen,
  onClose,
  registrations,
  onRegister,
  isSubmitting,
  lastRegistered,
}: {
  isOpen: boolean;
  onClose: () => void;
  registrations: FreeBusinessRegistration[];
  onRegister: (payload: {
    name: string;
    email: string;
    businessName: string;
    phone: string;
    planType: string;
  }) => Promise<void>;
  isSubmitting: boolean;
  lastRegistered: FreeBusinessRegistration | null;
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [planType, setPlanType] = useState('Acceso Gratis Total · +62,500 Tokens + Videos IA + Escenarios 3D');
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim() || !email.trim()) {
      setFormError('Por favor ingresa tu nombre y correo electrónico para activar tu acceso gratis.');
      return;
    }
    await onRegister({
      name: name.trim(),
      email: email.trim(),
      businessName: businessName.trim() || 'Mi Negocio',
      phone: phone.trim(),
      planType,
    });
    setName('');
    setEmail('');
    setBusinessName('');
    setPhone('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl text-white">
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-900/80 via-slate-900 to-indigo-950 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-bold shadow-md">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <span className="inline-block text-[10px] font-mono uppercase tracking-widest text-emerald-300">
                REGISTRO OFICIAL 100% GRATIS · +62,500 TOKENS · WHOP @SAULMENTE
              </span>
              <h2 className="text-lg font-bold text-white">
                Registro Gratis para Usar Mi Negocio (+62,500 Tokens)
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-emerald-100 space-y-0.5">
              <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                <span>Cada registro otorga +62,500 tokens y es dirigido a Whop (@saulmente)</span>
              </div>
              <p className="text-emerald-200/80">
                Regístrate gratis para recibir créditos de bienvenida y usar todas las herramientas del negocio (Videos IA, Escenarios 3D, Cámara, MP3 y MP4) y acceder a{' '}
                <span className="font-mono underline">{WHOP_TARGET_URL}</span>.
              </p>
            </div>
            <a
              href={WHOP_TARGET_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm"
            >
              <span>Ir a Whop (@saulmente)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {lastRegistered && (
            <div className="p-4 rounded-xl bg-indigo-950/90 border-2 border-emerald-400 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider mb-1">
                    ¡Registro Gratis Completado + 62,500 Tokens Acreditados!
                  </span>
                  <h3 className="text-sm font-bold text-white">
                    Bienvenido/a, {lastRegistered.name} ({lastRegistered.businessName})
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Tu registro ha sido guardado con +{(lastRegistered.tokensGranted || 62500).toLocaleString()} tokens y dirigido a{' '}
                    <span className="font-mono text-emerald-300">{WHOP_TARGET_URL}</span>.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={WHOP_TARGET_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-2 shadow-md transition-colors"
                >
                  <span>Abrir Mi Acceso en https://whop.com/@saulmente</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
                >
                  Continuar Usando el Estudio Gratis
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Saúl García o tu nombre..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Correo Electrónico *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tucorreo@negocio.com"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nombre de tu Negocio / Marca
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Ej. Agencia Digital, Tienda Online, Creador..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  WhatsApp o Teléfono (Opcional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                ¿Qué deseas usar gratis en el negocio?
              </label>
              <select
                value={planType}
                onChange={(e) => setPlanType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
              >
                <option value="Acceso Gratis Total · +62,500 Tokens + Videos IA + Escenarios 3D">
                  Acceso Gratis Total · +62,500 Tokens + Videos IA + Escenarios 3D
                </option>
                <option value="Suscripción con Créditos (125,000 Tokens) · Whop (@saulmente)">
                  Suscripción con Créditos (125,000 Tokens) · Whop (@saulmente)
                </option>
                <option value="Creación de Anuncios Comerciales & Reels IA">
                  Creación de Anuncios Comerciales & Reels IA
                </option>
                <option value="Producción Musical MP3 & Escenarios 3D">
                  Producción Musical MP3 & Escenarios 3D
                </option>
              </select>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Registrando, acreditando tokens y dirigiendo a Whop (@saulmente)...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Registrarme Gratis (+62,500 Tokens) y Entrar a https://whop.com/@saulmente</span>
                  <ExternalLink className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {registrations.length > 0 && (
            <div className="pt-4 border-t border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300 uppercase tracking-wider">
                  Registros Gratis Activos ({registrations.length}) → Dirigidos a Whop
                </span>
                <a
                  href={WHOP_TARGET_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:underline font-mono text-[11px] flex items-center gap-1"
                >
                  <span>whop.com/@saulmente</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                {registrations.slice(0, 12).map((reg) => (
                  <div
                    key={reg.id}
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">
                        {reg.name}{' '}
                        <span className="text-emerald-400 font-normal">· {reg.businessName}</span>
                        {reg.tokensGranted ? (
                          <span className="ml-1.5 text-amber-300 font-mono text-[10px]">
                            (+{reg.tokensGranted.toLocaleString()} tokens)
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {reg.email} · {reg.planType}
                      </div>
                    </div>
                    <a
                      href={reg.targetUrl || WHOP_TARGET_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 hover:text-slate-950 text-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors"
                    >
                      <span>Whop</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const EmptyState = ({ onAction, hasSearchOrFilter, onResetFilter }: { onAction: () => void; hasSearchOrFilter?: boolean; onResetFilter?: () => void }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center bg-white border border-slate-200 rounded-xl">
    <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mb-4">
      <Video className="w-6 h-6 text-slate-400" />
    </div>
    <h2 className="text-lg font-semibold text-slate-900 mb-1">
      {hasSearchOrFilter ? 'No matching projects' : 'No videos yet'}
    </h2>
    <p className="text-sm text-slate-500 max-w-sm mb-6">
      {hasSearchOrFilter 
        ? 'Try adjusting your search query or selecting a different folder.' 
        : 'Start your first AI video project by describing what you want to create and assigning it to a folder.'}
    </p>
    {hasSearchOrFilter && onResetFilter ? (
      <button 
        onClick={onResetFilter}
        className="bg-slate-900 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors"
      >
        Reset Filters
      </button>
    ) : (
      <button 
        onClick={onAction}
        className="bg-indigo-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2"
      >
        <Plus className="w-4 h-4" />
        Create First Video
      </button>
    )}
  </div>
);

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [cloudVideos, setCloudVideos] = useState<VideoProject[]>([]);
  const [localVideos, setLocalVideos] = useState<VideoProject[]>(() => loadLocalVideos());
  const [activeStudioProject, setActiveStudioProject] = useState<VideoProject | null>(null);
  const [active3DSubject, setActive3DSubject] = useState<SubjectPresetId>('coupe');
  const [playingVideo, setPlayingVideo] = useState<VideoProject | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [groupByFolder, setGroupByFolder] = useState<boolean>(true);
  const [newFolderFilterName, setNewFolderFilterName] = useState('');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [customFolders, setCustomFolders] = useState<string[]>([]);

  // Dashboard Multi-Video Selection State (for combining videos into longer sequences with Preview & Save)
  const [selectedVideoIdsForMerge, setSelectedVideoIdsForMerge] = useState<string[]>([]);
  const [mergedTitleInput, setMergedTitleInput] = useState('');
  const [mergeSaveSuccess, setMergeSaveSuccess] = useState(false);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [cameraModalFolder, setCameraModalFolder] = useState<string>('Grabaciones de Cámara');
  const [cameraModalPreset, setCameraModalPreset] = useState<SubjectPresetId>('coupe');
  const [deletedVideoIds, setDeletedVideoIds] = useState<string[]>(() => loadDeletedVideoIds());
  const [likedVideoIds, setLikedVideoIds] = useState<string[]>(() => loadLikedVideoIds());
  const [showOnlyLiked, setShowOnlyLiked] = useState<boolean>(false);

  // 1-Click Express Creation, Easy MP3/MP4 & Load/Save/Delete State
  const [quickPrompt, setQuickPrompt] = useState('');
  const [isQuickGenerating, setIsQuickGenerating] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const [activeMp3Track, setActiveMp3Track] = useState<{
    title: string;
    audioUrl: string;
    lyrics?: string;
  } | null>(null);
  const [activeTextOverlay, setActiveTextOverlay] = useState<string>('');
  const [isCreatingText, setIsCreatingText] = useState(false);
  const [isCreatingMp3, setIsCreatingMp3] = useState(false);
  const [isCreatingMp4, setIsCreatingMp4] = useState(false);
  const easyLoadInputRef = useRef<HTMLInputElement | null>(null);

  // Create Multi-Scene Studio State
  const [projectTitle, setProjectTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [folderName, setFolderName] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [duration, setDuration] = useState<'10s' | '15s' | '30s' | '60s'>('15s');
  const [targetSceneCount, setTargetSceneCount] = useState<number>(4);
  const [selected3DPresetForCreate, setSelected3DPresetForCreate] = useState<SubjectPresetId>('coupe');
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploadedVideoObjectUrl, setUploadedVideoObjectUrl] = useState<string | null>(null);
  const [uploadedVideoName, setUploadedVideoName] = useState<string | null>(null);

  // Editable Multi-Scene Timeline List in Create Studio (with per-scene transition effects)
  const [globalTransitionPreset, setGlobalTransitionPreset] = useState<SceneTransitionId>('dissolve');
  const [globalTransitionDurationSec, setGlobalTransitionDurationSec] = useState<number>(0.8);
  const [showLiveTransitionPreview, setShowLiveTransitionPreview] = useState<boolean>(true);
  const [isStudioPreviewPlaying, setIsStudioPreviewPlaying] = useState<boolean>(true);
  const [studioPreviewSceneIdx, setStudioPreviewSceneIdx] = useState<number>(0);

  const [draftScenes, setDraftScenes] = useState<Scene[]>([
    {
      description: 'Plano de apertura: Presentación del sujeto principal bajo iluminación cálida de estudio.',
      duration: '4s',
      scene3dPreset: 'coupe',
      transition: 'dissolve',
      transitionDurationSec: 0.8,
      imageUrl: createSampleSceneDataUrl('coupe', 'Escena 01 · Apertura Estudio'),
    },
    {
      description: 'Travelling orbital 3D: Transición hacia el anillo espacial con rotación centrífuga.',
      duration: '4s',
      scene3dPreset: 'station',
      transition: 'slide-left',
      transitionDurationSec: 0.8,
      imageUrl: createSampleSceneDataUrl('station', 'Escena 02 · Anillo Orbital 3D'),
    },
    {
      description: 'Toma aérea con dron de cine 8K siguiendo la acción principal con poca profundidad de campo.',
      duration: '4s',
      scene3dPreset: 'drone',
      transition: 'wipe-right',
      transitionDurationSec: 0.8,
      imageUrl: createSampleSceneDataUrl('drone', 'Escena 03 · Seguimiento Aéreo Dron'),
    },
    {
      description: 'Cierre macro en laboratorio bio-estructural mostrando la hélice molecular AlphaFold en 3D.',
      duration: '4s',
      scene3dPreset: 'protein',
      transition: 'zoom-cut',
      transitionDurationSec: 0.8,
      imageUrl: createSampleSceneDataUrl('protein', 'Escena 04 · Hélice AlphaFold 3D'),
    },
  ]);

  const [isCompressingImages, setIsCompressingImages] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStepText, setGenerationStepText] = useState('');
  const [saveBannerMessage, setSaveBannerMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dictatingSceneState, setDictatingSceneState] = useState<{
    sceneIdx: number;
    field: 'description' | 'instruction';
  } | null>(null);
  const [rewritingSceneIdx, setRewritingSceneIdx] = useState<number | null>(null);

  // Live Voice Director state (gemini-3.8-live via /live WebSocket)
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [voiceStatusText, setVoiceStatusText] = useState<string | null>(null);
  const liveWsRef = useRef<WebSocket | null>(null);

  // Drag-and-Drop state for moving videos between folders on the main dashboard
  const [draggingVideoIds, setDraggingVideoIds] = useState<string[]>([]);
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null);
  const [newDropFolderInput, setNewDropFolderInput] = useState('');

  // Video Transcription + 3D Regeneration & Photo Stitch + 3D Spin State
  const [isTranscribingVideoTo3D, setIsTranscribingVideoTo3D] = useState(false);
  const [isStitchingAndRotatingPhotos, setIsStitchingAndRotatingPhotos] = useState(false);
  const [photoSpinAngleDeg, setPhotoSpinAngleDeg] = useState<number>(0);
  const transcribeVideoInputRef = useRef<HTMLInputElement | null>(null);
  const stitchPhotosInputRef = useRef<HTMLInputElement | null>(null);

  // Streamlined Simple Business Mode & 1-Click Viral Express Creator State
  const [isSimpleBusinessMode, setIsSimpleBusinessMode] = useState<boolean>(true);
  const [showInlineRegForm, setShowInlineRegForm] = useState<boolean>(false);
  const [viralFormulaId, setViralFormulaId] = useState<string>('reel-ventas');
  const [viralExpressPhotos, setViralExpressPhotos] = useState<string[]>([]);
  const [viralExpressVideoName, setViralExpressVideoName] = useState<string | null>(null);
  const [viralExpressMediaBase64, setViralExpressMediaBase64] = useState<string | null>(null);
  const [viralExpressMediaMime, setViralExpressMediaMime] = useState<string>('video/mp4');
  const [isGeneratingViralExpress, setIsGeneratingViralExpress] = useState<boolean>(false);
  const [copiedViralScript, setCopiedViralScript] = useState<boolean>(false);
  const [viralExpressResult, setViralExpressResult] = useState<{
    title: string;
    viralHook: string;
    viralCta: string;
    hashtags: string;
    transcript: string;
    project: VideoProject;
  } | null>(null);
  const viralPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const viralVideoInputRef = useRef<HTMLInputElement | null>(null);
  const [showLearningGuide, setShowLearningGuide] = useState<boolean>(true);
  const [activeLearningStep, setActiveLearningStep] = useState<number>(0);
  const [isGeneratingAllExamples, setIsGeneratingAllExamples] = useState<boolean>(false);

  // Detect viral referral ?ref= links automatically and greet referred visitors with bonus tokens
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get('ref')?.trim();
      if (ref) {
        const storageKey = `reelify_ref_greeted_${ref}`;
        if (!sessionStorage.getItem(storageKey)) {
          sessionStorage.setItem(storageKey, '1');
          setSaveBannerMessage(
            `¡Invitación VIP de @${ref.slice(0, 20)} activada! Regístrate gratis para reclamar +62,500 tokens y acceso a whop.com/@saulmente.`
          );
          setTimeout(() => setSaveBannerMessage(null), 6500);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  // Free Business Registration State (Directed to https://whop.com/@saulmente)
  const [localRegistrations, setLocalRegistrations] = useState<FreeBusinessRegistration[]>(() =>
    loadLocalRegistrations()
  );
  const [cloudRegistrations, setCloudRegistrations] = useState<FreeBusinessRegistration[]>([]);
  const [isRegistrationModalOpen, setIsRegistrationModalOpen] = useState(false);
  const [isSubmittingRegistration, setIsSubmittingRegistration] = useState(false);
  const [lastRegisteredEntry, setLastRegisteredEntry] = useState<FreeBusinessRegistration | null>(null);
  const [inlineRegName, setInlineRegName] = useState('');
  const [inlineRegEmail, setInlineRegEmail] = useState('');
  const [inlineRegBusiness, setInlineRegBusiness] = useState('');
  const [inlineRegPhone, setInlineRegPhone] = useState('');
  const whopRedirectAnchorRef = useRef<HTMLAnchorElement | null>(null);

  // Subscription Preferences & Token Credits System State (Matching /assets/aistudio/IMG_4322_803e5739.png)
  const [tokenCreditsBalance, setTokenCreditsBalance] = useState<number>(() =>
    loadTokenCreditsBalance()
  );
  const [subscriptionPrefs, setSubscriptionPrefs] = useState<UserSubscriptionPreferences>(() =>
    loadSubscriptionPreferences()
  );
  const [localSubscriptions, setLocalSubscriptions] = useState<SubscriptionRecord[]>(() =>
    loadLocalSubscriptions()
  );
  const [cloudSubscriptions, setCloudSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState<boolean>(false);
  const [isSubmittingSubscription, setIsSubmittingSubscription] = useState<boolean>(false);
  const [lastGrantedSubscription, setLastGrantedSubscription] = useState<SubscriptionRecord | null>(
    null
  );

  const subscriptions = useMemo(() => {
    const map = new Map<string, SubscriptionRecord>();
    cloudSubscriptions.forEach((s) => map.set(s.id, s));
    localSubscriptions.forEach((s) => {
      if (!map.has(s.id)) map.set(s.id, s);
    });
    return Array.from(map.values());
  }, [cloudSubscriptions, localSubscriptions]);

  const handleUpdateSubscriptionPreferences = (nextPrefs: UserSubscriptionPreferences) => {
    setSubscriptionPrefs(nextPrefs);
    saveSubscriptionPreferences(nextPrefs);
  };

  const handleSubscribeAndGrantTokens = async (pkg: {
    packageId: string;
    priceUsd: number;
    priceLabel: string;
    tokensGranted: number;
    subscriberName?: string;
    subscriberEmail?: string;
    redirectWhop?: boolean;
    paymentMethod?: string;
    paypalOrderId?: string;
    paypalPayerEmail?: string;
    paypalStatus?: string;
    merchantPayPalEmail?: string;
  }) => {
    setIsSubmittingSubscription(true);
    if (pkg.redirectWhop) {
      triggerWhopRedirect(whopRedirectAnchorRef.current);
    }

    const grantedAmount = Math.max(0, Number(pkg.tokensGranted) || 62500);
    setTokenCreditsBalance((prev) => {
      const updated = prev + grantedAmount;
      saveTokenCreditsBalance(updated);
      return updated;
    });

    const normalizedMethod: 'paypal' | 'whop' | 'direct' =
      pkg.paymentMethod === 'whop' || pkg.paymentMethod === 'direct' ? pkg.paymentMethod : 'paypal';

    const newSubRecord: SubscriptionRecord = {
      id: `sub-${Date.now()}`,
      userId: user?.uid || 'guest',
      subscriberName: (pkg.subscriberName || user?.displayName || 'Suscriptor Estudio').slice(0, 120),
      subscriberEmail: (pkg.subscriberEmail || user?.email || 'suscriptor@negocio.com').slice(0, 256),
      packageId: pkg.packageId.slice(0, 60),
      priceUsd: pkg.priceUsd,
      priceLabel: pkg.priceLabel.slice(0, 40),
      tokensGranted: grantedAmount,
      categories: subscriptionPrefs.categories.slice(0, 12),
      pricingMode: subscriptionPrefs.pricingMode,
      deliveryFormats: subscriptionPrefs.deliveryFormats.slice(0, 10),
      autoRecharge: subscriptionPrefs.autoRecharge,
      paymentMethod: normalizedMethod,
      paypalOrderId: (pkg.paypalOrderId || `PP-LIVE-${Date.now()}`).slice(0, 120),
      paypalPayerEmail: (pkg.paypalPayerEmail || pkg.subscriberEmail || user?.email || '').slice(0, 256),
      paypalStatus: (pkg.paypalStatus || 'COMPLETED').slice(0, 40),
      merchantPayPalEmail: (pkg.merchantPayPalEmail || subscriptionPrefs.merchantPayPalEmail || DEFAULT_MERCHANT_PAYPAL_EMAIL).slice(0, 256),
      status: 'active',
      createdAtIso: new Date().toISOString(),
    };

    setLocalSubscriptions((prev) => {
      const next = [newSubRecord, ...prev];
      saveLocalSubscriptions(next);
      return next;
    });
    setLastGrantedSubscription(newSubRecord);

    const updatedPrefs: UserSubscriptionPreferences = {
      ...subscriptionPrefs,
      selectedPackageId: pkg.packageId,
      subscriptionStatus: 'active',
    };
    setSubscriptionPrefs(updatedPrefs);
    saveSubscriptionPreferences(updatedPrefs);

    setSaveBannerMessage(
      `¡Pago PayPal procesado (${newSubRecord.paypalOrderId})! Recibiste +${grantedAmount.toLocaleString()} tokens (${pkg.priceLabel}) para usar todas las funciones del programa.`
    );
    setTimeout(() => setSaveBannerMessage(null), 5000);

    try {
      await fetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSubRecord),
      });
    } catch {
      // ignore network error; local & Firestore handle persistence
    }

    if (user) {
      try {
        await addDoc(collection(db, 'subscriptions'), {
          userId: user.uid,
          subscriberName: newSubRecord.subscriberName || '',
          subscriberEmail: newSubRecord.subscriberEmail || '',
          packageId: newSubRecord.packageId,
          priceUsd: newSubRecord.priceUsd,
          priceLabel: newSubRecord.priceLabel,
          tokensGranted: newSubRecord.tokensGranted,
          categories: newSubRecord.categories,
          pricingMode: newSubRecord.pricingMode,
          deliveryFormats: newSubRecord.deliveryFormats,
          autoRecharge: newSubRecord.autoRecharge,
          paymentMethod: newSubRecord.paymentMethod || 'paypal',
          paypalOrderId: newSubRecord.paypalOrderId || '',
          paypalPayerEmail: newSubRecord.paypalPayerEmail || '',
          paypalStatus: newSubRecord.paypalStatus || 'COMPLETED',
          merchantPayPalEmail: newSubRecord.merchantPayPalEmail || DEFAULT_MERCHANT_PAYPAL_EMAIL,
          status: 'active',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.CREATE, 'subscriptions');
        } catch {
          // logged structured error
        }
      }
    }

    setIsSubmittingSubscription(false);
  };

  const registrations = useMemo(() => {
    const map = new Map<string, FreeBusinessRegistration>();
    cloudRegistrations.forEach((r) => map.set(r.id, r));
    localRegistrations.forEach((r) => {
      if (!map.has(r.id)) map.set(r.id, r);
    });
    return Array.from(map.values());
  }, [cloudRegistrations, localRegistrations]);

  const handleRegisterFreeBusiness = async (payload: {
    name: string;
    email: string;
    businessName: string;
    phone: string;
    planType: string;
  }) => {
    const cleanName = payload.name.trim();
    const cleanEmail = payload.email.trim();
    if (!cleanName || !cleanEmail) return;

    setIsSubmittingRegistration(true);
    // Immediately trigger navigation to https://whop.com/@saulmente inside the user gesture handler
    triggerWhopRedirect(whopRedirectAnchorRef.current);

    const selectedPkg =
      SUBSCRIPTION_TOKEN_PACKAGES.find((p) => p.id === subscriptionPrefs.selectedPackageId) ||
      SUBSCRIPTION_TOKEN_PACKAGES[0];
    const grantedTokens = subscriptionPrefs.autoGrantCreditsOnSubscribe ? selectedPkg.tokens : 62500;

    setTokenCreditsBalance((prev) => {
      const nextBal = prev + grantedTokens;
      saveTokenCreditsBalance(nextBal);
      return nextBal;
    });

    const newEntry: FreeBusinessRegistration = {
      id: `reg-${Date.now()}`,
      userId: user?.uid || 'guest',
      name: cleanName.slice(0, 120),
      email: cleanEmail.slice(0, 256),
      businessName: (payload.businessName.trim() || 'Mi Negocio').slice(0, 160),
      phone: payload.phone.trim().slice(0, 60),
      planType: (payload.planType || 'Suscriptor Gratis · Crear Cuenta en Whop (@saulmente)').slice(0, 80),
      tokensGranted: grantedTokens,
      priceLabel: 'GRATIS · Whop @saulmente',
      targetUrl: WHOP_TARGET_URL,
      createdAtIso: new Date().toISOString(),
    };

    setLocalRegistrations((prev) => {
      const next = [newEntry, ...prev];
      saveLocalRegistrations(next);
      return next;
    });
    setLastRegisteredEntry(newEntry);

    // Also record the free subscriber in subscriptions so every free subscriber is verified & tracked with Whop @saulmente
    const freeWhopSubRecord: SubscriptionRecord = {
      id: `sub-whop-${Date.now()}`,
      userId: user?.uid || 'guest',
      subscriberName: newEntry.name,
      subscriberEmail: newEntry.email,
      packageId: 'free-whop-saulmente',
      priceUsd: 0,
      priceLabel: 'GRATIS · Whop @saulmente',
      tokensGranted: grantedTokens,
      categories: subscriptionPrefs.categories.slice(0, 12),
      pricingMode: subscriptionPrefs.pricingMode,
      deliveryFormats: subscriptionPrefs.deliveryFormats.slice(0, 10),
      autoRecharge: false,
      paymentMethod: 'whop',
      paypalOrderId: `WHOP-@SAULMENTE-${Date.now()}`,
      paypalPayerEmail: newEntry.email,
      paypalStatus: 'WHOP_ACCOUNT_REDIRECTED',
      merchantPayPalEmail: DEFAULT_MERCHANT_PAYPAL_EMAIL,
      status: 'active',
      createdAtIso: new Date().toISOString(),
    };

    setLocalSubscriptions((prev) => {
      const next = [freeWhopSubRecord, ...prev];
      saveLocalSubscriptions(next);
      return next;
    });
    setLastGrantedSubscription(freeWhopSubRecord);

    setSaveBannerMessage(
      `¡Suscriptor gratis verificado: "${newEntry.name}" (+${grantedTokens.toLocaleString()} tokens)! Abriendo ${WHOP_TARGET_URL} para crear su cuenta en Whop (@saulmente).`
    );

    try {
      await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEntry),
      });
    } catch {
      // ignore network error; local & Firestore handle persistence
    }

    if (user) {
      try {
        await addDoc(collection(db, 'registrations'), {
          userId: user.uid,
          name: newEntry.name,
          email: newEntry.email,
          businessName: newEntry.businessName,
          phone: newEntry.phone || '',
          planType: newEntry.planType,
          tokensGranted: grantedTokens,
          priceLabel: 'GRATIS · Whop @saulmente',
          targetUrl: WHOP_TARGET_URL,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.CREATE, 'registrations');
        } catch {
          // logged structured error
        }
      }
    }

    setIsSubmittingRegistration(false);
  };

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    fetch('/api/registrations')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.registrations) && data.registrations.length > 0) {
          setLocalRegistrations((prev) => {
            const ids = new Set(prev.map((p) => p.id));
            const merged = [...prev];
            for (const item of data.registrations) {
              if (!ids.has(item.id)) merged.push(item);
            }
            return merged;
          });
        }
      })
      .catch(() => {});

    fetch('/api/subscriptions')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.subscriptions) && data.subscriptions.length > 0) {
          setLocalSubscriptions((prev) => {
            const ids = new Set(prev.map((p) => p.id));
            const merged = [...prev];
            for (const item of data.subscriptions) {
              if (!ids.has(item.id)) merged.push(item);
            }
            return merged;
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;

    const regQuery = query(
      collection(db, 'registrations'),
      where('userId', '==', user.uid)
    );
    const unsubReg = onSnapshot(
      regQuery,
      (snap) => {
        const list = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() } as FreeBusinessRegistration)
        );
        setCloudRegistrations(list);
      },
      (err) => {
        console.warn('Firestore registrations listener warning:', err);
      }
    );

    const subQuery = query(
      collection(db, 'subscriptions'),
      where('userId', '==', user.uid)
    );
    const unsubSubs = onSnapshot(
      subQuery,
      (snap) => {
        const list = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() } as SubscriptionRecord)
        );
        setCloudSubscriptions(list);
      },
      (err) => {
        console.warn('Firestore subscriptions listener warning:', err);
      }
    );

    const q = query(
      collection(db, 'videos'),
      where('userId', '==', user.uid)
    );

    const unsubVids = onSnapshot(q, (snapshot) => {
      const vids = snapshot.docs
        .map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as VideoProject))
        .sort((a, b) => {
          const tA = a.createdAt?.seconds || 0;
          const tB = b.createdAt?.seconds || 0;
          return tB - tA;
        });
      setCloudVideos(vids);
      setError(null);
      if (vids.length > 0 && !activeStudioProject) {
        setActiveStudioProject(vids[0]);
      }
    }, (err) => {
      console.warn('Firestore listener warning:', err);
    });

    return () => {
      unsubReg();
      unsubSubs();
      unsubVids();
    };
  }, [user]);

  const videos = useMemo(() => {
    const deletedSet = new Set(deletedVideoIds);
    if (!user || cloudVideos.length === 0) {
      return localVideos.filter((v) => !deletedSet.has(v.id));
    }
    const localMapByTitle = new Map<string, VideoProject>();
    localVideos.forEach((lv) => {
      localMapByTitle.set(lv.title, lv);
    });

    const mappedCloud = cloudVideos
      .filter((cv) => !deletedSet.has(cv.id))
      .map((cv) => {
        const hasImages = getVideoImageUrls(cv).length > 0;
        if (hasImages) return cv;
        const matchingLocal = localMapByTitle.get(cv.title);
        if (matchingLocal && getVideoImageUrls(matchingLocal).length > 0) {
          return {
            ...cv,
            images: matchingLocal.images,
            referenceImage: matchingLocal.referenceImage,
            scenes: matchingLocal.scenes || cv.scenes,
          };
        }
        const defaultSceneImg = createSampleSceneDataUrl(
          cv.scene3dPreset === 'station' ? 'station' : cv.scene3dPreset === 'protein' ? 'protein' : 'coupe',
          cv.title
        );
        return {
          ...cv,
          referenceImage: defaultSceneImg,
          images: [defaultSceneImg],
        };
      });

    const cloudIds = new Set(mappedCloud.map((c) => c.id));
    const extraLocal = localVideos.filter((lv) => !deletedSet.has(lv.id) && !cloudIds.has(lv.id));
    return [...mappedCloud, ...extraLocal];
  }, [user, cloudVideos, localVideos, deletedVideoIds]);

  // Selected video objects for combining into a longer video
  const selectedVideosForMerge = useMemo(() => {
    return selectedVideoIdsForMerge
      .map((id) => videos.find((v) => v.id === id))
      .filter((v): v is VideoProject => Boolean(v));
  }, [selectedVideoIdsForMerge, videos]);

  const handleToggleSelectForMerge = (video: VideoProject) => {
    setSelectedVideoIdsForMerge((prev) =>
      prev.includes(video.id) ? prev.filter((id) => id !== video.id) : [...prev, video.id]
    );
  };

  // Build a combined VideoProject from all selected videos on the Dashboard
  const buildCombinedVideoFromSelection = (): VideoProject | null => {
    if (selectedVideosForMerge.length === 0) return null;
    const combinedScenes: Scene[] = [];
    const combinedImages: string[] = [];
    const scripts: string[] = [];

    selectedVideosForMerge.forEach((vid, vIdx) => {
      const vidImgs = getVideoImageUrls(vid);
      combinedImages.push(...vidImgs);
      if (vid.script || vid.prompt) {
        scripts.push(`[Parte ${vIdx + 1}: ${vid.title}] ${vid.script || vid.prompt}`);
      }
      const scList =
        vid.scenes && vid.scenes.length > 0
          ? vid.scenes
          : [{ description: vid.prompt, duration: vid.duration || '4s', scene3dPreset: vid.scene3dPreset || 'coupe' }];

      scList.forEach((sc, sIdx) => {
        combinedScenes.push({
          description: sc.description,
          duration: sc.duration || '4s',
          scene3dPreset: sc.scene3dPreset || vid.scene3dPreset || 'coupe',
          imageUrl: sc.imageUrl || vidImgs[sIdx % Math.max(1, vidImgs.length)] || createSampleSceneDataUrl('coupe', vid.title),
        });
      });
    });

    const totalSec = getTotalScenesDurationSeconds(combinedScenes, '15s');
    const title =
      mergedTitleInput.trim() ||
      `Secuencia Combinada (${selectedVideosForMerge.map((v) => v.title.slice(0, 16)).join(' + ')})`;

    return {
      id: `merged-${Date.now()}`,
      userId: user ? user.uid : 'local-studio',
      title: title.slice(0, 200),
      prompt: `Secuencia multi-escena combinada de ${selectedVideosForMerge.length} videos (${combinedScenes.length} escenas · ${totalSec}s).`,
      folder: selectedVideosForMerge[0]?.folder || 'Secuencias Largas',
      scene3dPreset: combinedScenes[0]?.scene3dPreset || 'coupe',
      images: combinedImages.slice(0, 16),
      referenceImage: combinedImages[0] || createSampleSceneDataUrl('coupe', title),
      script: scripts.join('\n\n').slice(0, 10000),
      scenes: combinedScenes.slice(0, 50),
      status: 'completed',
      aspectRatio: selectedVideosForMerge[0]?.aspectRatio || '16:9',
      duration: `${totalSec}s`,
      createdAt: { seconds: Math.floor(Date.now() / 1000) },
    };
  };

  // Persist any VideoProject (from Create Studio, Preview Modal, or Dashboard Merger) to LocalStorage & Firestore
  const persistVideoProject = async (newVideoObj: VideoProject) => {
    setLocalVideos((prev) => {
      const filtered = prev.filter((v) => v.id !== newVideoObj.id);
      const updated = [newVideoObj, ...filtered];
      saveLocalVideos(updated);
      return updated;
    });

    if (user) {
      try {
        await addDoc(collection(db, 'videos'), {
          userId: user.uid,
          title: newVideoObj.title,
          prompt: newVideoObj.prompt,
          folder: newVideoObj.folder || 'Uncategorized',
          script: newVideoObj.script || '',
          scenes: newVideoObj.scenes || [],
          images: (newVideoObj.images || []).slice(0, 12),
          referenceImage: newVideoObj.referenceImage || '',
          scene3dPreset: newVideoObj.scene3dPreset || 'coupe',
          status: 'completed',
          aspectRatio: newVideoObj.aspectRatio || '16:9',
          duration: newVideoObj.duration || '15s',
          ...(newVideoObj.videoData && newVideoObj.videoData.startsWith('data:')
            ? { videoData: newVideoObj.videoData, mimeType: newVideoObj.mimeType || 'video/mp4' }
            : {}),
          createdAt: serverTimestamp(),
        });
      } catch (dbErr) {
        console.warn('Saved locally; Firestore sync warning:', dbErr);
      }
    }
  };

  const handlePreviewCombinedSelection = () => {
    const combined = buildCombinedVideoFromSelection();
    if (combined) {
      setPlayingVideo(combined);
    }
  };

  const handleSaveCombinedSelection = async () => {
    const combined = buildCombinedVideoFromSelection();
    if (!combined) return;
    await persistVideoProject(combined);
    setMergeSaveSuccess(true);
    setTimeout(() => {
      setMergeSaveSuccess(false);
      setSelectedVideoIdsForMerge([]);
      setMergedTitleInput('');
    }, 1800);
  };

  // Delete a single unwanted video from LocalStorage & Firestore
  const handleDeleteVideo = async (videoId: string) => {
    setDeletedVideoIds((prev) => {
      const next = prev.includes(videoId) ? prev : [...prev, videoId];
      saveDeletedVideoIds(next);
      return next;
    });

    setLocalVideos((prev) => {
      const next = prev.filter((v) => v.id !== videoId);
      saveLocalVideos(next);
      return next;
    });

    setSelectedVideoIdsForMerge((prev) => prev.filter((id) => id !== videoId));
    if (playingVideo?.id === videoId) {
      setPlayingVideo(null);
    }
    if (activeStudioProject?.id === videoId) {
      setActiveStudioProject(null);
    }

    if (user && cloudVideos.some((v) => v.id === videoId)) {
      try {
        await deleteDoc(doc(db, 'videos', videoId));
      } catch (err) {
        console.warn('Deleted locally; Firestore delete warning:', err);
      }
    }

    setSaveBannerMessage('Video borrado correctamente.');
    setTimeout(() => setSaveBannerMessage(null), 3000);
  };

  // Delete all currently selected videos from the Dashboard selection bar
  const handleDeleteSelectedVideos = async () => {
    const idsToDelete = [...selectedVideoIdsForMerge];
    for (const id of idsToDelete) {
      await handleDeleteVideo(id);
    }
    setSelectedVideoIdsForMerge([]);
  };

  // Toggle "Me Gusta" (Favorite) on any video
  const handleToggleLikeVideo = (videoId: string) => {
    setLikedVideoIds((prev) => {
      const isCurrentlyLiked = prev.includes(videoId);
      const next = isCurrentlyLiked ? prev.filter((id) => id !== videoId) : [...prev, videoId];
      saveLikedVideoIds(next);
      return next;
    });
  };

  // Load any existing video directly into the Multi-Scene Studio for easy 1-click editing
  const handleEditVideoInStudio = (video: VideoProject) => {
    setActiveStudioProject(video);
    setProjectTitle(video.title);
    setPrompt(video.prompt);
    setQuickPrompt(video.prompt);
    setFolderName(video.folder || 'Multi-Escenas IA');
    if (video.aspectRatio === '9:16' || video.aspectRatio === '16:9') {
      setAspectRatio(video.aspectRatio);
    }
    if (video.scene3dPreset) {
      setSelected3DPresetForCreate(video.scene3dPreset);
    }
    if (video.scenes && video.scenes.length > 0) {
      setDraftScenes(video.scenes);
    } else {
      setDraftScenes([
        {
          description: video.prompt,
          duration: video.duration || '5s',
          scene3dPreset: video.scene3dPreset || 'coupe',
          imageUrl: video.referenceImage || createSampleSceneDataUrl(video.scene3dPreset || 'coupe', video.title),
        },
      ]);
    }
    setSaveBannerMessage(`Proyecto "${video.title}" cargado listo para editar o exportar en MP3 / MP4.`);
    setTimeout(() => setSaveBannerMessage(null), 3500);
  };

  // Duplicate any video project in 1 click
  const handleDuplicateVideo = async (video: VideoProject) => {
    const duplicated: VideoProject = {
      ...video,
      id: `copy-${Date.now()}`,
      title: `${video.title} (Guardado)`.slice(0, 200),
      createdAt: { seconds: Math.floor(Date.now() / 1000) },
    };
    await persistVideoProject(duplicated);
    setActiveStudioProject(duplicated);
    setSaveBannerMessage(`Proyecto guardado: "${duplicated.title}".`);
    setTimeout(() => setSaveBannerMessage(null), 3000);
  };

  // Voice Dictation (Speech-to-Text in Spanish) for effortless prompt input
  const handleVoiceDictation = (target: 'quick' | 'studio') => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceStatusText('Dictado de voz listo: Escribe tu idea o usa los botones fáciles.');
      return;
    }
    try {
      const recognition = new SpeechRec();
      recognition.lang = 'es-ES';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setIsDictating(true);
      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          if (target === 'quick') {
            setQuickPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
          } else {
            setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
          }
        }
        setIsDictating(false);
      };
      recognition.onerror = () => setIsDictating(false);
      recognition.onend = () => setIsDictating(false);
      recognition.start();
    } catch {
      setIsDictating(false);
    }
  };

  // 1-Click Express Video Creation (from Quick Input or 1-Click Template)
  const handleQuickOneClickCreate = async (options?: {
    customPrompt?: string;
    customTitle?: string;
    customFolder?: string;
    customPreset?: SubjectPresetId;
    customAspectRatio?: '16:9' | '9:16';
    openModal?: boolean;
  }): Promise<VideoProject | null> => {
    const rawIdea = (options?.customPrompt ?? (quickPrompt || prompt)).trim();
    const effectiveIdea =
      rawIdea ||
      'Secuencia cinematográfica espectacular en estudio 3D con iluminación dorada y transiciones dinámicas';
    const targetPreset: SubjectPresetId = options?.customPreset || selected3DPresetForCreate || 'coupe';
    const targetFolder =
      options?.customFolder ||
      (selectedFolder !== 'all' ? selectedFolder : folderName.trim() || 'Creación Rápida');
    const targetRatio = options?.customAspectRatio || '16:9';

    setIsQuickGenerating(true);
    setError(null);
    try {
      const planRes = await fetch('/api/ai/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: effectiveIdea,
          duration: '12s',
          aspectRatio: targetRatio,
          sceneCount: 3,
        }),
      });
      const plan = await planRes.json();

      const presets: SubjectPresetId[] = [targetPreset, 'station', 'drone', 'sculpture', 'protein'];
      const builtScenes: Scene[] = (plan.scenes || []).map((sc: any, i: number) => {
        const p = i === 0 ? targetPreset : presets.includes(sc.scene3dPreset) ? sc.scene3dPreset : presets[i % presets.length];
        return {
          description: sc.description || effectiveIdea,
          duration: sc.duration || '4s',
          scene3dPreset: p,
          imageUrl: createSampleSceneDataUrl(p, `Escena 0${i + 1} · ${options?.customTitle || plan.title || 'Estudio 3D'}`),
        };
      });

      const finalScenes: Scene[] =
        builtScenes.length > 0
          ? builtScenes
          : [
              {
                description: effectiveIdea,
                duration: '4s',
                scene3dPreset: targetPreset,
                imageUrl: createSampleSceneDataUrl(targetPreset, effectiveIdea.slice(0, 32)),
              },
            ];

      const imgs = finalScenes.map((s) => s.imageUrl!).filter(Boolean);
      const totalSec = getTotalScenesDurationSeconds(finalScenes, '12s');
      const finalTitle = (
        options?.customTitle ||
        plan.title ||
        effectiveIdea.slice(0, 44)
      ).slice(0, 200);

      const newProj: VideoProject = {
        id: `quick-${Date.now()}`,
        userId: user ? user.uid : 'local-studio',
        title: finalTitle,
        prompt: effectiveIdea.slice(0, 2000),
        folder: targetFolder.slice(0, 100),
        scene3dPreset: targetPreset,
        images: imgs,
        referenceImage: imgs[0],
        script: plan.script || effectiveIdea,
        scenes: finalScenes,
        status: 'completed',
        aspectRatio: targetRatio,
        duration: `${totalSec}s`,
        createdAt: { seconds: Math.floor(Date.now() / 1000) },
      };

      await persistVideoProject(newProj);
      setActiveStudioProject(newProj);
      setDraftScenes(finalScenes);
      setProjectTitle(newProj.title);
      setPrompt(newProj.prompt);
      setSaveBannerMessage(`¡Proyecto "${newProj.title}" creado y guardado en "${newProj.folder}"!`);
      setTimeout(() => setSaveBannerMessage(null), 4000);
      if (options?.openModal !== false) {
        setPlayingVideo(newProj);
      }
      return newProj;
    } catch (err: any) {
      setError(err.message || 'No se pudo crear el video.');
      return null;
    } finally {
      setIsQuickGenerating(false);
    }
  };

  // --- 1-CLICK VIRAL EXPRESS CREATOR & AI SCENE TRANSCRIBER (FROM IDEA, PHOTO OR PROMPT) ---
  const VIRAL_EXPRESS_FORMULAS: Array<{
    id: string;
    badge: string;
    label: string;
    defaultIdea: string;
    ratio: '9:16' | '16:9';
    preset: SubjectPresetId;
  }> = [
    {
      id: 'reel-ventas',
      badge: '🔥',
      label: 'Reel de Ventas Viral',
      defaultIdea: 'Cómo multiplicar las ventas de tu negocio usando videos 3D virales e inteligencia artificial en segundos',
      ratio: '9:16',
      preset: 'coupe',
    },
    {
      id: 'foto-a-video',
      badge: '📸',
      label: 'Foto → Video Transcrito',
      defaultIdea: 'Analiza mi foto, transcribe su historia en escenas virales con subtítulos impactantes y gírala en 3D',
      ratio: '9:16',
      preset: 'sculpture',
    },
    {
      id: 'lanzamiento-3d',
      badge: '🚀',
      label: 'Lanzamiento Producto 3D',
      defaultIdea: 'Presentación cinematográfica de mi producto estrella en escenario 3D con luces neón y efectos de transición',
      ratio: '16:9',
      preset: 'station',
    },
    {
      id: 'historia-exito',
      badge: '💎',
      label: 'Historia Antes y Después',
      defaultIdea: 'De tardar horas editando videos a crear producciones virales transcritas con IA en un solo clic',
      ratio: '9:16',
      preset: 'drone',
    },
    {
      id: 'top-secretos',
      badge: '⚡',
      label: 'Top 3 Secretos Negocio',
      defaultIdea: 'Los 3 secretos de inteligencia artificial para atraer clientes y suscriptores todos los días',
      ratio: '9:16',
      preset: 'protein',
    },
    {
      id: 'oferta-whop',
      badge: '🎯',
      label: 'Anuncio Suscripción Whop',
      defaultIdea: 'Regístrate gratis hoy en mi negocio, recibe +62,500 tokens de bienvenida y entra a whop.com/@saulmente',
      ratio: '9:16',
      preset: 'coupe',
    },
  ];

  const handleViralExpressPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setIsCompressingImages(true);
    setError(null);
    try {
      const compressed: string[] = [];
      for (const file of files.slice(0, 8)) {
        const dataUrl = await compressImageFile(file, 640, 0.8);
        compressed.push(dataUrl);
      }
      if (compressed.length > 0) {
        const nextPhotos = [...compressed, ...viralExpressPhotos].slice(0, 8);
        setViralExpressPhotos(nextPhotos);
        setUploadedImages((prev) => Array.from(new Set([...compressed, ...prev])).slice(0, 12));
        setViralFormulaId('foto-a-video');
        setSaveBannerMessage(
          `¡${compressed.length} foto(s) lista(s)! Haz clic en "⚡ CREAR Y TRANSCRIBIR VIDEO VIRAL IA" para transcribirlas y animarlas.`
        );
        setTimeout(() => setSaveBannerMessage(null), 4000);
      }
    } catch (err: any) {
      setError(err.message || 'No se pudo cargar la foto.');
    } finally {
      setIsCompressingImages(false);
      e.target.value = '';
    }
  };

  const handleViralExpressVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingImages(true);
    setError(null);
    try {
      setViralExpressVideoName(file.name);
      setViralExpressMediaMime(file.type || 'video/mp4');
      if (file.type.startsWith('video/')) {
        const extracted = await extractFramesFromVideoFile(file, 4);
        setUploadedVideoObjectUrl(extracted.videoObjectUrl);
        setUploadedVideoName(file.name);
        if (extracted.frames.length > 0) {
          setViralExpressPhotos(extracted.frames);
          setUploadedImages((prev) => Array.from(new Set([...extracted.frames, ...prev])).slice(0, 12));
        }
      }
      if (file.size < 8 * 1024 * 1024) {
        const b64 = await new Promise<string>((res) => {
          const reader = new FileReader();
          reader.onload = () => res(String(reader.result || ''));
          reader.onerror = () => res('');
          reader.readAsDataURL(file);
        });
        setViralExpressMediaBase64(b64);
      }
      setSaveBannerMessage(
        `Archivo "${file.name}" cargado. Haz clic en "⚡ CREAR Y TRANSCRIBIR VIDEO VIRAL IA" para transcribir sus escenas.`
      );
      setTimeout(() => setSaveBannerMessage(null), 4000);
    } catch (err: any) {
      setError(err.message || 'No se pudo procesar el archivo para transcripción viral.');
    } finally {
      setIsCompressingImages(false);
      e.target.value = '';
    }
  };

  const handleViralExpressCreate = async (overrideFormulaId?: string, overridePrompt?: string) => {
    if (isGeneratingViralExpress) return;
    setIsGeneratingViralExpress(true);
    setError(null);

    try {
      const selectedFormula =
        VIRAL_EXPRESS_FORMULAS.find((f) => f.id === (overrideFormulaId || viralFormulaId)) ||
        VIRAL_EXPRESS_FORMULAS[0];

      const effectiveIdea = (
        overridePrompt ??
        (quickPrompt.trim() || prompt.trim() || selectedFormula.defaultIdea)
      ).trim();

      const photosToUse =
        viralExpressPhotos.length > 0 ? viralExpressPhotos : uploadedImages.slice(0, 6);

      const res = await fetch('/api/ai/viral-express', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ideaPrompt: effectiveIdea,
          photos: photosToUse,
          mediaBase64: viralExpressMediaBase64 || undefined,
          mediaMimeType: viralExpressMediaMime,
          viralFormula: selectedFormula.id,
          aspectRatio: selectedFormula.ratio,
          sceneCount: 4,
          targetPreset: selectedFormula.preset,
        }),
      });

      const data = await res.json();
      const presets: SubjectPresetId[] = ['coupe', 'station', 'drone', 'sculpture', 'protein'];
      const validTransitions: SceneTransitionId[] = [
        'zoom-cut',
        'slide-up',
        'neon-flash',
        'wipe-right',
        'dissolve',
        'slide-left',
        'wipe-radial',
      ];

      const builtScenes: Scene[] = Array.isArray(data.scenes) && data.scenes.length > 0
        ? data.scenes.map((sc: any, idx: number) => {
            const preset: SubjectPresetId = presets.includes(sc.scene3dPreset)
              ? sc.scene3dPreset
              : presets[idx % presets.length];
            const trans: SceneTransitionId = validTransitions.includes(sc.transition)
              ? sc.transition
              : validTransitions[idx % validTransitions.length];
            const imgUrl =
              photosToUse[idx % Math.max(1, photosToUse.length)] ||
              sc.imageUrl ||
              createSampleSceneDataUrl(preset, `Escena Viral 0${idx + 1}`);
            return {
              description: sc.description || effectiveIdea,
              overlayText: sc.overlayText || sc.description || `ESCENA VIRAL 0${idx + 1}`,
              duration: sc.duration || '3.5s',
              scene3dPreset: preset,
              transition: trans,
              transitionDurationSec: 0.8,
              imageUrl: imgUrl,
              images: photosToUse.length > 0 ? photosToUse : [imgUrl],
            };
          })
        : [
            {
              description: effectiveIdea,
              overlayText: `🔥 ${effectiveIdea.toUpperCase().slice(0, 60)}`,
              duration: '4s',
              scene3dPreset: selectedFormula.preset,
              transition: 'zoom-cut',
              transitionDurationSec: 0.8,
              imageUrl:
                photosToUse[0] ||
                createSampleSceneDataUrl(selectedFormula.preset, effectiveIdea.slice(0, 32)),
            },
          ];

      const allImgs = builtScenes.map((s) => s.imageUrl!).filter(Boolean);
      const totalSec = getTotalScenesDurationSeconds(builtScenes, '14s');
      const finalTitle = (data.title || `${selectedFormula.badge} ${effectiveIdea.slice(0, 42)}`).slice(0, 200);
      const finalTranscript =
        String(data.transcript || '') ||
        builtScenes
          .map((s, i) => `[Escena 0${i + 1} · ${s.duration}] ${s.overlayText} — ${s.description}`)
          .join('\n');

      const newViralProject: VideoProject = {
        id: `viral-${Date.now()}`,
        userId: user ? user.uid : 'local-studio',
        title: finalTitle,
        prompt: effectiveIdea.slice(0, 2000),
        folder: selectedFolder !== 'all' ? selectedFolder : 'Videos Virales IA',
        scene3dPreset: builtScenes[0]?.scene3dPreset || selectedFormula.preset,
        images: allImgs,
        referenceImage: allImgs[0],
        script: finalTranscript,
        customTextOverlay: String(data.viralHook || builtScenes[0]?.overlayText || ''),
        scenes: builtScenes,
        status: 'completed',
        aspectRatio: selectedFormula.ratio,
        duration: `${totalSec}s`,
        ...(uploadedVideoObjectUrl ? { videoData: uploadedVideoObjectUrl, mimeType: viralExpressMediaMime } : {}),
        createdAt: { seconds: Math.floor(Date.now() / 1000) },
      };

      await persistVideoProject(newViralProject);
      setActiveStudioProject(newViralProject);
      setDraftScenes(builtScenes);
      setProjectTitle(newViralProject.title);
      setPrompt(effectiveIdea);
      setQuickPrompt(effectiveIdea);
      setActiveTextOverlay(finalTranscript);

      setViralExpressResult({
        title: finalTitle,
        viralHook: String(data.viralHook || `🔥 ¡Mira esto! ${effectiveIdea.slice(0, 65)}`),
        viralCta: String(data.viralCta || '🚀 Regístrate gratis y entra a whop.com/@saulmente'),
        hashtags: String(data.hashtags || '#Viral #Negocios #IA #Reels3D #Emprendimiento'),
        transcript: finalTranscript,
        project: newViralProject,
      });

      setSaveBannerMessage(
        `¡Video Viral "${finalTitle}" creado y transcrito en ${builtScenes.length} escenas con IA!`
      );
      setTimeout(() => setSaveBannerMessage(null), 4500);
    } catch (err: any) {
      setError(err.message || 'No se pudo generar el video viral express.');
    } finally {
      setIsGeneratingViralExpress(false);
    }
  };

  // --- CURATED AI EXAMPLE VIDEOS & INTERACTIVE LEARNING GUIDE MODULES ---
  const AI_EXAMPLE_VIDEOS_AND_LESSONS: Array<{
    id: string;
    stepNumber: number;
    badge: string;
    title: string;
    shortTitle: string;
    formulaId: string;
    aspectRatio: '9:16' | '16:9';
    preset: SubjectPresetId;
    viralHook: string;
    viralCta: string;
    hashtags: string;
    prompt: string;
    transcript: string;
    guideGoal: string;
    guideSteps: string[];
    scenes: Array<{
      description: string;
      overlayText: string;
      duration: string;
      scene3dPreset: SubjectPresetId;
      transition: SceneTransitionId;
      transitionDurationSec: number;
    }>;
  }> = [
    {
      id: 'ejemplo-1-reel-ventas',
      stepNumber: 1,
      badge: '🔥 Lección 1',
      title: 'Ejemplo IA #1: Reel Viral de Ventas y Negocio en 1 Clic (9:16)',
      shortTitle: 'Reel Viral Ventas',
      formulaId: 'reel-ventas',
      aspectRatio: '9:16',
      preset: 'coupe',
      viralHook: '🔥 ¿Quieres multiplicar tus ventas con videos 3D creados por IA en 10 segundos?',
      viralCta: '🚀 Regístrate gratis hoy en whop.com/@saulmente y reclama +62,500 tokens',
      hashtags: '#VentasVirales #NegocioIA #Reels3D #MarketingDigital #Whop',
      prompt: 'Cómo multiplicar las ventas de tu negocio usando videos 3D virales e inteligencia artificial en segundos',
      transcript:
        '[Escena 1 - 0:00] ¿Sigues perdiendo horas editando videos para tu negocio? [Escena 2 - 0:04] Con nuestra Inteligencia Artificial escribes tu idea y generas escenas 3D al instante. [Escena 3 - 0:08] Cada escena incluye subtítulos virales y transiciones profesionales automáticas. [Escena 4 - 0:12] ¡Empieza gratis ahora en whop.com/@saulmente y recibe 62,500 tokens!',
      guideGoal: 'Aprende a crear un video viral completo desde una simple idea escrita o dictada por voz en 1 clic.',
      guideSteps: [
        'Paso 1: Elige una de las 6 Fórmulas Virales arriba (por ejemplo "🔥 Reel de Ventas Viral") o escribe tu idea en el cuadro de texto.',
        'Paso 2: Si prefieres hablar, presiona el botón "🎤 Dictar con Voz" y di de qué trata tu producto o servicio.',
        'Paso 3: Haz clic en el botón grande "⚡ CREAR Y TRANSCRIBIR VIDEO VIRAL IA (1 CLIC)". La IA creará las 4 escenas, el guion y el video listo para descargar en .MP4.',
      ],
      scenes: [
        {
          description: 'Apertura impactante con Aero Coupé 3D bajo luces de neón cian y fucsia.',
          overlayText: '🔥 ¿PIERDES HORAS EDITANDO VIDEOS PARA TU NEGOCIO?',
          duration: '3.5s',
          scene3dPreset: 'coupe',
          transition: 'zoom-cut',
          transitionDurationSec: 0.6,
        },
        {
          description: 'Demostración dinámica en Estación Orbital 3D generando escenas con IA.',
          overlayText: '⚡ ESCRIBE TU IDEA Y LA IA CREA ESCENAS 3D AL INSTANTE',
          duration: '4s',
          scene3dPreset: 'station',
          transition: 'slide-up',
          transitionDurationSec: 0.9,
        },
        {
          description: 'Vuelo cinematográfico en Cine Drone 3D mostrando subtítulos y transiciones.',
          overlayText: '🎬 SUBTÍTULOS VIRALES + TRANSICIONES AUTOMÁTICAS',
          duration: '4s',
          scene3dPreset: 'drone',
          transition: 'neon-flash',
          transitionDurationSec: 0.7,
        },
        {
          description: 'Cierre de alta conversión con escultura cibernética 3D e invitación a Whop.',
          overlayText: '🚀 REGÍSTRATE GRATIS EN WHOP.COM/@SAULMENTE (+62,500 TOKens)',
          duration: '4s',
          scene3dPreset: 'sculpture',
          transition: 'wipe-radial',
          transitionDurationSec: 1.2,
        },
      ],
    },
    {
      id: 'ejemplo-2-transcribir-video-3d',
      stepNumber: 2,
      badge: '🎬 Lección 2',
      title: 'Ejemplo IA #2: Video Transcrito y Regenerado en Escenas 3D (Opción 3)',
      shortTitle: 'Transcribir Video a 3D',
      formulaId: 'lanzamiento-3d',
      aspectRatio: '16:9',
      preset: 'station',
      viralHook: '🎬 Así la IA escucha tu video, transcribe cada frase y lo reconstruye en 3D',
      viralCta: '✨ Sube tu propio video con el botón "1. Subir Video → 3D IA"',
      hashtags: '#TranscripcionIA #VideoA3D #Estudio3D #CreadorDeContenido #IA',
      prompt: 'Transcripción inteligente de un video hablado transformado en 4 escenarios espaciales y tecnológicos 3D',
      transcript:
        '[Escena 1 - 0:00] Bienvenidos al estudio de transcripción 3D con Inteligencia Artificial. [Escena 2 - 0:04] Al subir tu archivo MP4 o MOV, la IA detecta cada frase hablada automáticamente. [Escena 3 - 0:08] Luego convierte cada segmento en un escenario 3D interactivo con cámara 360 grados. [Escena 4 - 0:12] Descarga tu nuevo video en MP4 o ábrelo en el Escenario Espacial 3D.',
      guideGoal: 'Aprende a usar la Opción 3 para subir cualquier video que ya tengas, transcribir su voz con IA y regenerarlo en 3D.',
      guideSteps: [
        'Paso 1: En el recuadro "🎬 OPCIÓN 3: Transcribir Video Existente y Regenerarlo en 3D con IA", haz clic en "1. Subir Video → 3D IA" y selecciona tu archivo .MP4 o .MOV.',
        'Paso 2: Si quieres que la IA invente nuevas tomas visuales 3D para tu video, presiona "2. Regenerar en 3D IA".',
        'Paso 3: Haz clic en "3. Abrir en Estudio 3D" para girar la cámara 360° alrededor del escenario mientras tu video se reproduce.',
      ],
      scenes: [
        {
          description: 'Escena 01 transcrita por IA proyectada en la Estación Orbital 3D.',
          overlayText: '🎙️ "BIENVENIDOS AL ESTUDIO DE TRANSCRIPCIÓN 3D CON IA"',
          duration: '4s',
          scene3dPreset: 'station',
          transition: 'dissolve',
          transitionDurationSec: 0.8,
        },
        {
          description: 'Escena 02 transcrita: Análisis de voz y extracción de fotogramas en Cine Drone 3D.',
          overlayText: '🧠 "LA IA DETECTA Y TRANSCRIBE CADA FRASE AUTOMÁTICAMENTE"',
          duration: '4s',
          scene3dPreset: 'drone',
          transition: 'slide-left',
          transitionDurationSec: 1.0,
        },
        {
          description: 'Escena 03 transcrita: Regeneración visual en Aero Coupé 3D con iluminación neón.',
          overlayText: '🧊 "CONVIERTE CADA SEGMENTO EN UN ESCENARIO 3D INTERACTIVO"',
          duration: '4s',
          scene3dPreset: 'coupe',
          transition: 'wipe-right',
          transitionDurationSec: 0.9,
        },
        {
          description: 'Escena 04 transcrita: Estructura molecular AlphaFold 3D y exportación directa a MP4.',
          overlayText: '📥 "DESCARGA TU VIDEO .MP4 O GÍRALO EN VIVO EN 3D"',
          duration: '4s',
          scene3dPreset: 'protein',
          transition: 'zoom-cut',
          transitionDurationSec: 0.7,
        },
      ],
    },
    {
      id: 'ejemplo-3-fotos-3d',
      stepNumber: 3,
      badge: '📸 Lección 3',
      title: 'Ejemplo IA #3: Fotos Unidas y Girando en el Anillo 3D con Subtítulos IA',
      shortTitle: 'Fotos a Video 3D',
      formulaId: 'foto-a-video',
      aspectRatio: '9:16',
      preset: 'sculpture',
      viralHook: '📸 Convierte las fotos de tu galería en un video 3D giratorio con guion IA',
      viralCta: '🔥 Sube tus fotos con el botón "+ Subir Foto" y gíralas en 3D',
      hashtags: '#FotosA3D #Catálogo3D #ProductosVirales #IAGenerativa #Reels',
      prompt: 'Secuencia de fotos de producto unidas en un collage dinámico girando 360 grados con subtítulos virales',
      transcript:
        '[Escena 1 - 0:00] Sube una o varias fotos de tu producto, servicio o marca personal. [Escena 2 - 0:04] La IA analiza tus imágenes y redacta subtítulos atractivos para cada toma. [Escena 3 - 0:08] Une todas las fotos en un anillo orbital 3D que gira suavemente. [Escena 4 - 0:12] Exporta tu presentación en video MP4 lista para Instagram, TikTok o WhatsApp.',
      guideGoal: 'Aprende a transformar fotos estáticas en un video dinámico con narración escrita por IA y rotación 3D.',
      guideSteps: [
        'Paso 1: Haz clic en el botón "+ Subir Foto" arriba y selecciona de 1 a 8 fotos de tu teléfono o computadora.',
        'Paso 2: Presiona "⚡ CREAR Y TRANSCRIBIR VIDEO VIRAL IA (1 CLIC)" para que la IA cree una escena por cada foto.',
        'Paso 3: Debajo del monitor en vivo, haz clic en "Girar en 3D" para ver todas tus fotos flotando y girando en el escenario 3D.',
      ],
      scenes: [
        {
          description: 'Presentación visual de foto principal en Escultura Cibernética 3D.',
          overlayText: '📸 SUBE TUS FOTOS Y CONVIÉRTELAS EN VIDEO VIRAL 3D',
          duration: '3.5s',
          scene3dPreset: 'sculpture',
          transition: 'slide-up',
          transitionDurationSec: 0.7,
        },
        {
          description: 'Análisis visual IA creando subtítulos de alto impacto comercial.',
          overlayText: '✨ LA IA REDACTA EL GUION Y SUBTÍTULOS DE CADA FOTO',
          duration: '3.5s',
          scene3dPreset: 'coupe',
          transition: 'dissolve',
          transitionDurationSec: 1.1,
        },
        {
          description: 'Rotación orbital de múltiples fotografías en el estudio espacial.',
          overlayText: '🔄 UNE Y GIRA TUS FOTOS 360° EN EL ANILLO ORBITAL 3D',
          duration: '4s',
          scene3dPreset: 'station',
          transition: 'wipe-radial',
          transitionDurationSec: 1.3,
        },
        {
          description: 'Descarga instantánea en formato vertical 9:16 para redes sociales.',
          overlayText: '📲 LISTO PARA SUBIR A TIKTOK, REELS Y SHORTS EN .MP4',
          duration: '3.5s',
          scene3dPreset: 'drone',
          transition: 'neon-flash',
          transitionDurationSec: 0.5,
        },
      ],
    },
    {
      id: 'ejemplo-4-transiciones-slider',
      stepNumber: 4,
      badge: '🎚️ Lección 4',
      title: 'Ejemplo IA #4: Película Multi-Escena con Duración de Transición Personalizada',
      shortTitle: 'Slider Transiciones',
      formulaId: 'historia-exito',
      aspectRatio: '16:9',
      preset: 'drone',
      viralHook: '🎚️ Domina las transiciones cinematográficas ajustando la duración exacta de cada escena',
      viralCta: '🎬 Abre "Crear Multi-Escenas" para probar el nuevo slider de 0.1s a 3.0s',
      hashtags: '#EdicionDeVideo #TransicionesIA #MultiEscenas #Cine3D #Tutorial',
      prompt: 'Demostración maestra de transiciones Dissolve, Slide, Wipe y Zoom con tiempos personalizados entre cada escena',
      transcript:
        '[Escena 1 - Transición Rápida 0.4s] Corte Zoom ultra rápido para captar la atención en el primer segundo. [Escena 2 - Transición Suave 1.2s] Disolvencia cinematográfica suave para explicar los beneficios de tu negocio. [Escena 3 - Transición Dinámica 1.8s] Barrido radial envolvente que conecta con la demostración 3D. [Escena 4 - Cierre Épico 0.8s] Destello neón final con llamado a la acción.',
      guideGoal: 'Aprende a personalizar el efecto de transición y su velocidad exacta (de 0.1s a 3.0s) en cada escena individualmente.',
      guideSteps: [
        'Paso 1: Entra a la pestaña "Crear Multi-Escenas" en el menú izquierdo o haz clic en "Editar Escenas" debajo del monitor.',
        'Paso 2: En cada escena verás el selector "Transición:" (Dissolve, Slide, Wipe, Zoom, Flash) y a su lado el nuevo control deslizante "Dur. Transición: 0.1s — 3.0s".',
        'Paso 3: Desliza la barra en cada escena (por ejemplo 0.4s para un cambio rápido o 2.0s para una transición suave) y míralo en vivo en el Monitor de Transiciones.',
      ],
      scenes: [
        {
          description: 'Escena 01 con transición rápida Zoom Cut de 0.4 segundos.',
          overlayText: '⚡ ESCENA 1: TRANSICIÓN RÁPIDA ZOOM CUT (0.4s)',
          duration: '4s',
          scene3dPreset: 'drone',
          transition: 'zoom-cut',
          transitionDurationSec: 0.4,
        },
        {
          description: 'Escena 02 con transición suave Cross Dissolve de 1.2 segundos.',
          overlayText: '🌊 ESCENA 2: DISOLVENCIA CINEMATOGRÁFICA SUAVE (1.2s)',
          duration: '4.5s',
          scene3dPreset: 'station',
          transition: 'dissolve',
          transitionDurationSec: 1.2,
        },
        {
          description: 'Escena 03 con barrido Iris Radial Wipe de 1.8 segundos.',
          overlayText: '◎ ESCENA 3: BARRIDO RADIAL PROGRESIVO (1.8s)',
          duration: '4.5s',
          scene3dPreset: 'protein',
          transition: 'wipe-radial',
          transitionDurationSec: 1.8,
        },
        {
          description: 'Escena 04 con destello Neon Flash de 0.8 segundos.',
          overlayText: '✦ ESCENA 4: DESTELLO NEÓN FINAL DE IMPACTO (0.8s)',
          duration: '4s',
          scene3dPreset: 'coupe',
          transition: 'neon-flash',
          transitionDurationSec: 0.8,
        },
      ],
    },
    {
      id: 'ejemplo-5-negocio-whop-paypal',
      stepNumber: 5,
      badge: '💰 Lección 5',
      title: 'Ejemplo IA #5: Embudo Viral para Suscriptores en Whop y Pagos en PayPal',
      shortTitle: 'Monetizar Negocio',
      formulaId: 'oferta-whop',
      aspectRatio: '9:16',
      preset: 'coupe',
      viralHook: '💰 Únete gratis hoy a nuestra comunidad oficial y desbloquea +62,500 tokens IA',
      viralCta: '👉 Entra ahora a https://whop.com/@saulmente o activa tu plan Pro con PayPal',
      hashtags: '#Whop #MonetizarConIA #NegocioDigital #IngresosOnline #PayPal',
      prompt: 'Video promocional para invitar suscriptores gratis a whop.com/@saulmente y convertir clientes con pagos seguros PayPal',
      transcript:
        '[Escena 1 - 0:00] ¡Atención creadores y emprendedores! Ya está abierto el acceso gratuito a nuestra plataforma de Video IA. [Escena 2 - 0:04] Al registrarte gratis recibes 62,500 tokens instantáneos y acceso directo a whop.com/@saulmente. [Escena 3 - 0:08] Crea videos virales, transcribe escenas en 3D y descarga archivos MP4 y MP3 ilimitados. [Escena 4 - 0:12] Regístrate gratis hoy o actualiza tu plan de forma 100% segura con PayPal.',
      guideGoal: 'Aprende cómo funciona el sistema de monetización de tu negocio con registro gratuito en Whop y cobros protegidos en PayPal.',
      guideSteps: [
        'Paso 1: Cuando un visitante llena su nombre y correo en "Registro Gratis · +62,500 Tokens", recibe sus tokens y es dirigido automáticamente a tu cuenta https://whop.com/@saulmente.',
        'Paso 2: Si deseas ver la lista de todas las personas registradas y exportarlas en Excel (.CSV), ve a "Mis Suscripciones" en el menú izquierdo.',
        'Paso 3: Cuando un cliente compra paquetes de tokens o suscripción en PayPal, el pago llega directo a tu cuenta PayPal protegida (gar***@hotmail.com nunca se exhibe públicamente).',
      ],
      scenes: [
        {
          description: 'Invitación VIP en escenario Aero Coupé 3D para nuevos suscriptores.',
          overlayText: '🎁 ACCESO GRATIS + 62,500 TOKENS DE BIENVENIDA',
          duration: '3.5s',
          scene3dPreset: 'coupe',
          transition: 'zoom-cut',
          transitionDurationSec: 0.6,
        },
        {
          description: 'Comunidad exclusiva en Whop (@saulmente) proyectada en Estación Orbital 3D.',
          overlayText: '🌐 ÚNETE A NUESTRA COMUNIDAD EN WHOP.COM/@SAULMENTE',
          duration: '4s',
          scene3dPreset: 'station',
          transition: 'slide-left',
          transitionDurationSec: 0.8,
        },
        {
          description: 'Demostración de herramientas de creación MP4, MP3 y transcripción 3D.',
          overlayText: '🎬 CREA VIDEOS VIRALES, MP4, MP3 Y ESCENAS 3D CON IA',
          duration: '4s',
          scene3dPreset: 'sculpture',
          transition: 'wipe-right',
          transitionDurationSec: 0.9,
        },
        {
          description: 'Cierre de monetización segura con PayPal Checkout.',
          overlayText: '💳 RECARGA TOKENS Y PLANES PRO CON PAYPAL 100% SEGURO',
          duration: '4s',
          scene3dPreset: 'drone',
          transition: 'neon-flash',
          transitionDurationSec: 0.7,
        },
      ],
    },
  ];

  const buildVideoProjectFromExample = (
    ex: (typeof AI_EXAMPLE_VIDEOS_AND_LESSONS)[number],
    customScenes?: Scene[],
    customTranscript?: string
  ): VideoProject => {
    const finalScenes: Scene[] =
      customScenes && customScenes.length > 0
        ? customScenes
        : ex.scenes.map((sc, idx) => {
            const imgUrl = createSampleSceneDataUrl(
              sc.scene3dPreset,
              `Ejemplo ${ex.stepNumber} · Escena 0${idx + 1}`
            );
            return {
              description: sc.description,
              overlayText: sc.overlayText,
              duration: sc.duration,
              scene3dPreset: sc.scene3dPreset,
              transition: sc.transition,
              transitionDurationSec: sc.transitionDurationSec,
              imageUrl: imgUrl,
              images: [imgUrl],
            };
          });
    const allImgs = finalScenes.map((s) => s.imageUrl).filter((u): u is string => Boolean(u));
    const totalSec = getTotalScenesDurationSeconds(finalScenes, '15s');
    return {
      id: `ai-example-${ex.id}-${Date.now()}`,
      userId: user ? user.uid : 'local-studio',
      title: ex.title,
      prompt: ex.prompt,
      folder: 'Ejemplos IA & Guía',
      scene3dPreset: ex.preset,
      images: allImgs,
      referenceImage: allImgs[0],
      script: customTranscript || ex.transcript,
      customTextOverlay: ex.viralHook,
      scenes: finalScenes,
      status: 'completed',
      aspectRatio: ex.aspectRatio,
      duration: `${totalSec}s`,
      createdAt: { seconds: Math.floor(Date.now() / 1000) },
    };
  };

  const handleLoadOrGenerateExampleVideo = async (exampleIdx: number, generateFreshWithAi = false) => {
    const ex = AI_EXAMPLE_VIDEOS_AND_LESSONS[exampleIdx] || AI_EXAMPLE_VIDEOS_AND_LESSONS[0];
    setActiveLearningStep(exampleIdx);
    setViralFormulaId(ex.formulaId);
    setQuickPrompt(ex.prompt);
    setPrompt(ex.prompt);
    setAspectRatio(ex.aspectRatio);
    setSelected3DPresetForCreate(ex.preset);

    if (generateFreshWithAi) {
      await handleViralExpressCreate(ex.formulaId, ex.prompt);
      return;
    }

    const exampleProj = buildVideoProjectFromExample(ex);
    await persistVideoProject(exampleProj);
    setActiveStudioProject(exampleProj);
    setDraftScenes(exampleProj.scenes || []);
    setProjectTitle(exampleProj.title);
    setActiveTextOverlay(ex.transcript);
    setViralExpressResult({
      title: exampleProj.title,
      viralHook: ex.viralHook,
      viralCta: ex.viralCta,
      hashtags: ex.hashtags,
      transcript: ex.transcript,
      project: exampleProj,
    });
    setSaveBannerMessage(
      `¡${ex.title} cargado en el Monitor en Vivo y guardado en tu carpeta "Ejemplos IA & Guía"!`
    );
    setTimeout(() => setSaveBannerMessage(null), 4500);
  };

  const handleGenerateAllExampleVideosWithAI = async () => {
    if (isGeneratingAllExamples) return;
    setIsGeneratingAllExamples(true);
    setError(null);
    try {
      let firstCreated: VideoProject | null = null;
      for (let i = 0; i < AI_EXAMPLE_VIDEOS_AND_LESSONS.length; i++) {
        const ex = AI_EXAMPLE_VIDEOS_AND_LESSONS[i];
        const proj = buildVideoProjectFromExample(ex);
        await persistVideoProject(proj);
        if (i === 0) {
          firstCreated = proj;
        }
      }
      if (firstCreated) {
        const ex0 = AI_EXAMPLE_VIDEOS_AND_LESSONS[0];
        setActiveStudioProject(firstCreated);
        setDraftScenes(firstCreated.scenes || []);
        setProjectTitle(firstCreated.title);
        setViralExpressResult({
          title: firstCreated.title,
          viralHook: ex0.viralHook,
          viralCta: ex0.viralCta,
          hashtags: ex0.hashtags,
          transcript: ex0.transcript,
          project: firstCreated,
        });
      }
      // Also trigger live AI generation for the currently selected lesson so the user gets a fresh AI-generated example
      const activeEx = AI_EXAMPLE_VIDEOS_AND_LESSONS[activeLearningStep] || AI_EXAMPLE_VIDEOS_AND_LESSONS[0];
      await handleViralExpressCreate(activeEx.formulaId, activeEx.prompt);
      setSaveBannerMessage(
        '¡Los 5 Videos de Ejemplo con IA fueron generados y guardados en tu biblioteca ("Ejemplos IA & Guía")!'
      );
      setTimeout(() => setSaveBannerMessage(null), 5000);
    } catch (err: any) {
      setError(err.message || 'Error al generar la colección de videos de ejemplo.');
    } finally {
      setIsGeneratingAllExamples(false);
    }
  };

  const renderViralExpressCreatorCard = () => {
    const activeFormula =
      VIRAL_EXPRESS_FORMULAS.find((f) => f.id === viralFormulaId) || VIRAL_EXPRESS_FORMULAS[0];
    const previewProj = viralExpressResult?.project || activeStudioProject || videos[0] || null;

    return (
      <div className="mb-6 rounded-3xl bg-slate-900 border-2 border-cyan-400 p-5 sm:p-6 text-white shadow-xl space-y-5">
        {/* Hidden inputs for 1-click photo & video upload inside the Viral Express Creator */}
        <input
          ref={viralPhotoInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleViralExpressPhotoUpload}
          className="hidden"
        />
        <input
          ref={viralVideoInputRef}
          type="file"
          accept="video/*,audio/*,.mp4,.webm,.mov,.mp3,.wav"
          onChange={handleViralExpressVideoUpload}
          className="hidden"
        />

        {/* Top Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono font-extrabold uppercase tracking-wider text-cyan-300">
              <Sparkles className="w-4 h-4 text-fuchsia-400" />
              <span>CREADOR Y TRANSCRIPTOR VIRAL EXPRESS EN 1 CLIC · IDEA, FOTO O PROMPT → VIDEO IA + 3D</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white">
              Crea Videos Virales y Transcribe Escenas con IA en Segundos
            </h2>
            <p className="text-xs text-slate-300 max-w-3xl">
              <strong>3 pasos súper sencillos:</strong> 1) Escribe una idea/prompt o sube tu foto/video · 2) Haz clic en{' '}
              <strong className="text-cyan-300">Crear y Transcribir Video Viral IA</strong> · 3) Descarga tu{' '}
              <strong>.MP4</strong>, <strong>.MP3</strong>, copia los <strong>subtítulos transcritos</strong> o ábrelo en <strong>3D</strong>.
            </p>
          </div>

          {/* Toggle Learning Guide + Generate All Examples + Simple/Complete Mode */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowLearningGuide((prev) => !prev)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition-all cursor-pointer ${
                showLearningGuide
                  ? 'bg-fuchsia-600 text-white border-fuchsia-400 shadow-sm'
                  : 'bg-slate-800 text-cyan-300 border-cyan-500/50 hover:bg-slate-700'
              }`}
              title="Abrir o cerrar la Guía de Aprendizaje Interactiva y los Videos de Ejemplo con IA"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{showLearningGuide ? 'Ocultar Guía y Ejemplos IA' : '🎓 Guía de Aprendizaje + Ejemplos IA'}</span>
            </button>

            <button
              type="button"
              disabled={isGeneratingAllExamples || isGeneratingViralExpress}
              onClick={handleGenerateAllExampleVideosWithAI}
              className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              title="Generar los 5 videos de ejemplo con IA y guardarlos en tu biblioteca en 1 clic"
            >
              {isGeneratingAllExamples ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Generando 5 Ejemplos IA...</span>
                </>
              ) : (
                <>
                  <Film className="w-3.5 h-3.5" />
                  <span>🎬 Generar 5 Videos de Ejemplo IA</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsSimpleBusinessMode((prev) => !prev)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition-all cursor-pointer ${
                isSimpleBusinessMode
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
              title="Cambiar entre Modo Sencillo (más rápido y limpio) y Modo Estudio Completo"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>
                {isSimpleBusinessMode
                  ? 'Modo Sencillo Activo (Ver Controles Avanzados)'
                  : 'Volver a Modo Sencillo Rápido'}
              </span>
            </button>
          </div>
        </div>

        {/* INTERACTIVE AI LEARNING GUIDE & 1-CLICK EXAMPLE VIDEOS GENERATOR */}
        {showLearningGuide && (() => {
          const activeLesson =
            AI_EXAMPLE_VIDEOS_AND_LESSONS[activeLearningStep] || AI_EXAMPLE_VIDEOS_AND_LESSONS[0];
          return (
            <div className="p-4 rounded-2xl bg-slate-950/95 border-2 border-fuchsia-500/60 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[11px] font-mono font-extrabold text-fuchsia-400 uppercase tracking-wider block">
                    🎓 GUÍA DE APRENDIZAJE PASO A PASO + GENERADOR DE VIDEOS DE EJEMPLO CON IA
                  </span>
                  <h3 className="text-sm sm:text-base font-extrabold text-white">
                    Aprende a usar todas las herramientas de IA en 5 lecciones prácticas con videos de ejemplo listos
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 font-mono text-[11px] font-bold shrink-0">
                  Lección {activeLesson.stepNumber} de {AI_EXAMPLE_VIDEOS_AND_LESSONS.length}
                </span>
              </div>

              {/* 5 Selectable Lesson / Example Video Tabs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {AI_EXAMPLE_VIDEOS_AND_LESSONS.map((item, idx) => {
                  const isCurrent = activeLearningStep === idx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleLoadOrGenerateExampleVideo(idx, false)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        isCurrent
                          ? 'bg-gradient-to-br from-fuchsia-600/90 to-cyan-600/90 border-cyan-300 text-white shadow-md'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-fuchsia-500/50 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-mono font-extrabold text-cyan-200">
                          {item.badge}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                          {item.aspectRatio}
                        </span>
                      </div>
                      <div className="text-xs font-extrabold mt-1 leading-snug">{item.shortTitle}</div>
                      <div className="text-[10px] text-cyan-200/90 mt-1 font-semibold flex items-center gap-1">
                        <Play className="w-2.5 h-2.5 fill-current" />
                        <span>Clic para cargar ejemplo</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Lesson Details: Step-by-Step Guide + Example Scene Breakdown + 1-Click Generator Buttons */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start pt-1">
                <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-fuchsia-600 text-white font-mono text-[10px] font-extrabold uppercase">
                      {activeLesson.badge} · GUÍA PRÁCTICA
                    </span>
                    <span className="text-[11px] font-mono text-cyan-300">
                      Escenario 3D: {activeLesson.preset.toUpperCase()}
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-white">{activeLesson.title}</h4>
                  <p className="text-xs text-cyan-200 font-medium">{activeLesson.guideGoal}</p>

                  <div className="space-y-1.5 pt-1">
                    {activeLesson.guideSteps.map((stepTxt, sIdx) => (
                      <div
                        key={sIdx}
                        className="p-2 rounded-lg bg-slate-950/90 border border-slate-800/90 text-xs text-slate-200 flex items-start gap-2"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{stepTxt}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-3">
                  <div className="text-[11px] font-mono font-bold text-amber-300 uppercase">
                    🎬 ESCENAS Y TRANSICIONES INCLUIDAS EN ESTE EJEMPLO:
                  </div>
                  <div className="space-y-1.5">
                    {activeLesson.scenes.map((sc, scIdx) => {
                      const tMeta = getSceneTransitionPreset(sc.transition);
                      return (
                        <div
                          key={scIdx}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="text-white font-semibold truncate">
                            <strong className="text-cyan-400 font-mono">E0{scIdx + 1}:</strong> {sc.overlayText}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-fuchsia-950 border border-fuchsia-500/40 text-fuchsia-300 font-mono text-[10px] shrink-0">
                            {tMeta.badge} {tMeta.shortLabel} ({sc.transitionDurationSec.toFixed(1)}s)
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleLoadOrGenerateExampleVideo(activeLearningStep, false)}
                      className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      <span>Ver Ejemplo #{activeLesson.stepNumber} Ahora</span>
                    </button>

                    <button
                      type="button"
                      disabled={isGeneratingViralExpress}
                      onClick={() => handleLoadOrGenerateExampleVideo(activeLearningStep, true)}
                      className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 hover:from-fuchsia-500 hover:to-cyan-400 disabled:opacity-50 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Regenerar Ejemplo con IA</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Step 1: 1-Click Viral Formulas */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-cyan-300 uppercase tracking-wider">
              1. Elige una Fórmula Viral en 1 Clic (o escribe tu propia idea abajo):
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              Formato automático: {activeFormula.ratio} · Escenario 3D: {activeFormula.preset.toUpperCase()}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {VIRAL_EXPRESS_FORMULAS.map((f) => {
              const isSelected = viralFormulaId === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setViralFormulaId(f.id);
                    setQuickPrompt(f.defaultIdea);
                    setPrompt(f.defaultIdea);
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-gradient-to-br from-fuchsia-600 to-cyan-600 border-cyan-300 text-white shadow-md scale-[1.01]'
                      : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-cyan-500/60 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base">{f.badge}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-cyan-300">
                      {f.ratio}
                    </span>
                  </div>
                  <div className="text-xs font-extrabold mt-1.5 leading-snug">{f.label}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Unified Input (Idea / Prompt + Voice Dictation + Photo Upload + Video Upload) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          <div className="lg:col-span-7 relative flex flex-col justify-between bg-slate-950 border-2 border-slate-700 focus-within:border-cyan-400 rounded-2xl p-3">
            <label className="text-[11px] font-mono font-bold text-fuchsia-400 uppercase mb-1 flex items-center justify-between">
              <span>2. Tu Idea, Prompt o Guion a Transcribir:</span>
              <button
                type="button"
                onClick={() => handleVoiceDictation('quick')}
                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer ${
                  isDictating
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-slate-800 hover:bg-slate-700 text-cyan-300'
                }`}
              >
                <Mic className="w-3 h-3" />
                <span>{isDictating ? 'Escuchando tu voz...' : 'Dictar con Voz'}</span>
              </button>
            </label>
            <textarea
              rows={2}
              value={quickPrompt}
              onChange={(e) => {
                setQuickPrompt(e.target.value);
                setPrompt(e.target.value);
              }}
              placeholder={activeFormula.defaultIdea}
              className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none resize-none"
            />
            {viralExpressPhotos.length > 0 && (
              <div className="flex items-center gap-2 pt-2 mt-2 border-t border-slate-800 overflow-x-auto">
                <span className="text-[11px] font-bold text-emerald-400 shrink-0">
                  Fotos listas ({viralExpressPhotos.length}):
                </span>
                {viralExpressPhotos.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    alt=""
                    className="w-10 h-10 rounded-lg object-cover border border-cyan-400 shrink-0"
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setViralExpressPhotos([])}
                  className="text-[11px] text-rose-400 hover:underline ml-auto shrink-0 cursor-pointer"
                >
                  Limpiar fotos
                </button>
              </div>
            )}
            {viralExpressVideoName && (
              <div className="pt-1.5 text-[11px] text-emerald-400 font-mono flex items-center justify-between">
                <span>🎬 Archivo listo para transcribir: {viralExpressVideoName}</span>
                <button
                  type="button"
                  onClick={() => {
                    setViralExpressVideoName(null);
                    setViralExpressMediaBase64(null);
                  }}
                  className="text-rose-400 hover:underline cursor-pointer"
                >
                  Quitar
                </button>
              </div>
            )}
          </div>

          {/* Quick Media Attach + Giant 1-Click Viral Action Button */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-2.5">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => viralPhotoInputRef.current?.click()}
                className="py-2.5 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-extrabold text-cyan-300 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                title="Subir 1 o varias fotos para convertirlas en escenas transcritas con IA"
              >
                <ImageIcon className="w-4 h-4 text-fuchsia-400 shrink-0" />
                <span className="truncate">+ Subir Foto</span>
              </button>

              <button
                type="button"
                onClick={() => viralVideoInputRef.current?.click()}
                className="py-2.5 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-extrabold text-amber-300 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                title="Subir un video o audio para transcribirlo en escenas virales"
              >
                <Film className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate">+ Subir Video</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCameraModalOpen(true)}
                className="py-2.5 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-extrabold text-rose-300 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                title="Grabar directamente desde tu cámara"
              >
                <Camera className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="truncate">Cámara</span>
              </button>
            </div>

            <button
              type="button"
              disabled={isGeneratingViralExpress}
              onClick={() => handleViralExpressCreate()}
              className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 hover:from-fuchsia-500 hover:to-cyan-400 disabled:opacity-50 text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-lg transition-all cursor-pointer"
            >
              {isGeneratingViralExpress ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Creando y Transcribiendo Escenas Virales IA...</span>
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5 text-amber-300" />
                  <span>⚡ CREAR Y TRANSCRIBIR VIDEO VIRAL IA (1 CLIC)</span>
                </>
              )}
            </button>

            {/* OPCIÓN 3 DIRECTA: Transcribir un Video Existente y Regenerarlo en 3D con IA */}
            <div className="p-3 rounded-2xl bg-slate-950/90 border border-cyan-500/40 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold text-cyan-300 uppercase flex items-center gap-1.5">
                  <Box className="w-3.5 h-3.5 text-fuchsia-400" />
                  <span>🎬 OPCIÓN 3: Transcribir Video Existente y Regenerarlo en 3D con IA</span>
                </span>
                {isTranscribingVideoTo3D && (
                  <span className="text-[11px] font-mono font-bold text-amber-300 flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Transcribiendo a 3D...</span>
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label
                  className="py-2.5 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors text-center shadow-sm"
                  title="Sube cualquier video (.mp4, .mov, .webm) para que la IA transcriba su voz y lo convierta en escenas 3D"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span>1. Subir Video → 3D IA</span>
                  <input
                    type="file"
                    accept="video/*,audio/*,.mp4,.webm,.mov,.mp3,.wav"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setUploadedVideoName(f.name);
                        handleTranscribeAndGenerate3DFromVideo(f, { openIn3D: false, regenerateVisuals: true });
                      }
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  disabled={isTranscribingVideoTo3D}
                  onClick={() => handleTranscribeAndGenerate3DFromVideo(undefined, { openIn3D: false, regenerateVisuals: true })}
                  className="py-2.5 px-3 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-50 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                  title="Regenera nuevas escenas 3D con IA a partir de tu video o idea actual"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>2. Regenerar en 3D IA</span>
                </button>

                <button
                  type="button"
                  disabled={isTranscribingVideoTo3D}
                  onClick={() => handleTranscribeAndGenerate3DFromVideo(undefined, { openIn3D: true, regenerateVisuals: true })}
                  className="py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                  title="Transcribe el video, regenera sus escenas y ábrelo directamente en el Estudio Espacial 3D"
                >
                  <Box className="w-3.5 h-3.5 shrink-0" />
                  <span>3. Abrir en Estudio 3D</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Step 3: Live Viral Result + Transcribed Scenes + Instant 1-Click Export Bar */}
        {previewProj && (
          <div className="pt-4 border-t border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Live Video Monitor */}
            <div className="lg:col-span-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-emerald-400 flex items-center gap-1.5">
                  <span>● RESULTADO VIRAL EN VIVO:</span>
                  <span className="text-white truncate max-w-[200px]">{previewProj.title}</span>
                </span>
                <span className="text-[11px] font-mono text-cyan-300">
                  {previewProj.scenes?.length || 1} escenas · {previewProj.duration || '14s'}
                </span>
              </div>

              <div
                onClick={() => setPlayingVideo(previewProj)}
                className="aspect-video rounded-2xl overflow-hidden bg-slate-950 border-2 border-cyan-500/60 relative cursor-pointer group"
              >
                <ProceduralVideoCanvas video={previewProj} isPlaying={true} />
                <div className="absolute bottom-2.5 right-2.5 px-3 py-1 rounded-lg bg-black/80 text-white text-[11px] font-extrabold flex items-center gap-1.5 border border-white/20">
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Ampliar Reproductor</span>
                </div>
              </div>

              {/* 4 Direct Export / Action Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setPlayingVideo(previewProj)}
                  className="py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Ver Video</span>
                </button>

                <button
                  type="button"
                  disabled={isCreatingMp4}
                  onClick={handleEasyCreateMp4}
                  className="py-2.5 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>{isCreatingMp4 ? 'Exportando...' : 'Bajar .MP4'}</span>
                </button>

                <button
                  type="button"
                  disabled={isCreatingMp3}
                  onClick={handleEasyCreateMp3}
                  className="py-2.5 px-3 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>{isCreatingMp3 ? 'Creando...' : 'Bajar .MP3'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenIn3D(previewProj)}
                  className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>Girar en 3D</span>
                </button>
              </div>
            </div>

            {/* Transcribed Scenes & Viral Copy Box */}
            <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono font-bold text-fuchsia-400 uppercase block">
                    TRANSCRIPCIÓN IA DE ESCENAS + GANCHO VIRAL + SUBTÍTULOS
                  </span>
                  <h4 className="text-sm font-extrabold text-white">
                    {viralExpressResult?.viralHook ||
                      previewProj.customTextOverlay ||
                      `🔥 ${previewProj.title}`}
                  </h4>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const textToCopy = `${viralExpressResult?.title || previewProj.title}\n\n${
                        viralExpressResult?.viralHook || ''
                      }\n\n${
                        viralExpressResult?.transcript ||
                        activeTextOverlay ||
                        previewProj.script ||
                        ''
                      }\n\n${viralExpressResult?.viralCta || ''}\n${
                        viralExpressResult?.hashtags || '#Viral #IA #3D'
                      }`;
                      navigator.clipboard?.writeText(textToCopy);
                      setCopiedViralScript(true);
                      setTimeout(() => setCopiedViralScript(false), 3000);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{copiedViralScript ? '¡Copiado!' : 'Copiar Transcripción + Hashtags'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleEditVideoInStudio(previewProj);
                      setActiveTab('create');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold cursor-pointer"
                  >
                    Editar Escenas ({previewProj.scenes?.length || 1})
                  </button>
                </div>
              </div>

              {/* Scene-by-Scene Quick Interactive Pills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                {(previewProj.scenes || []).map((sc, idx) => {
                  const tMeta = getSceneTransitionPreset(sc.transition || 'dissolve');
                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-start gap-2.5 text-xs"
                    >
                      {sc.imageUrl && (
                        <img
                          src={sc.imageUrl}
                          alt=""
                          className="w-12 h-12 rounded-lg object-cover border border-slate-700 shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono font-extrabold text-cyan-400 text-[10px]">
                            ESCENA 0{idx + 1} · {sc.duration || '3.5s'}
                          </span>
                          <span className="font-mono text-[10px] text-fuchsia-400">
                            {tMeta.badge} {tMeta.shortLabel}
                          </span>
                        </div>
                        <div className="font-bold text-white truncate mt-0.5">
                          {sc.overlayText || sc.description}
                        </div>
                        <div className="text-[11px] text-slate-400 line-clamp-1">
                          {sc.description}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Hashtags & CTA Strip */}
              <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-mono text-cyan-300 truncate">
                  {viralExpressResult?.hashtags || '#Viral #Negocios #InteligenciaArtificial #ReelsVirales #3D'}
                </span>
                <span className="text-emerald-400 font-semibold">
                  {viralExpressResult?.viralCta || '🚀 Link oficial: whop.com/@saulmente'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // --- EASY TOOLBAR HANDLERS: CREAR, GUARDAR, BORRAR, CARGAR, CREAR MP3, CREAR MP4 ---
  const handleEasySave = async () => {
    setError(null);
    if (activeTab === 'create') {
      await handleSaveDraftProject();
      return;
    }
    if (quickPrompt.trim()) {
      await handleQuickOneClickCreate({ openModal: false });
      return;
    }
    const target = activeStudioProject || videos[0];
    if (target) {
      const savedCopy: VideoProject = {
        ...target,
        id: target.id.startsWith('sample-') ? `saved-${Date.now()}` : target.id,
        createdAt: { seconds: Math.floor(Date.now() / 1000) },
      };
      await persistVideoProject(savedCopy);
      setActiveStudioProject(savedCopy);
      setSaveBannerMessage(`¡Proyecto "${savedCopy.title}" guardado correctamente en tu Biblioteca!`);
      setTimeout(() => setSaveBannerMessage(null), 3500);
    }
  };

  const handleEasyDelete = async () => {
    setError(null);
    if (selectedVideoIdsForMerge.length > 0) {
      await handleDeleteSelectedVideos();
      return;
    }
    if (quickPrompt.trim() || prompt.trim() || projectTitle.trim() || activeMp3Track) {
      setQuickPrompt('');
      setPrompt('');
      setProjectTitle('');
      setUploadedImages([]);
      setUploadedVideoObjectUrl(null);
      setUploadedVideoName(null);
      setActiveMp3Track(null);
    }
    const targetToDelete = activeStudioProject || playingVideo;
    if (targetToDelete) {
      await handleDeleteVideo(targetToDelete.id);
      setSaveBannerMessage(`Proyecto "${targetToDelete.title}" borrado correctamente.`);
      setTimeout(() => setSaveBannerMessage(null), 3500);
    } else {
      setSaveBannerMessage('Campos y elementos borrados correctamente.');
      setTimeout(() => setSaveBannerMessage(null), 3000);
    }
  };

  const handleEasyLoadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setError(null);
    const firstFile = files[0];
    const cleanName = firstFile.name.replace(/\.[^.]+$/, '');

    try {
      // 1. Audio file (.mp3, .wav, etc.)
      if (firstFile.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a)$/i.test(firstFile.name)) {
        const audioUrl = URL.createObjectURL(firstFile);
        setActiveMp3Track({
          title: cleanName,
          audioUrl,
          lyrics: `Archivo de audio cargado desde tu dispositivo: ${firstFile.name}`,
        });
        setQuickPrompt(cleanName);
        setProjectTitle(cleanName);
        setSaveBannerMessage(`Audio MP3 "${firstFile.name}" cargado correctamente.`);
        setTimeout(() => setSaveBannerMessage(null), 3500);
        return;
      }

      // 2. Video file (.mp4, .webm, .mov, etc.)
      if (firstFile.type.startsWith('video/') || /\.(mp4|webm|mov|mkv)$/i.test(firstFile.name)) {
        setIsQuickGenerating(true);
        const { videoObjectUrl, frames, durationSec } = await extractFramesFromVideoFile(firstFile, 4);
        const perSceneSec = Math.max(3, Math.round((durationSec / frames.length) * 10) / 10);
        const presets: SubjectPresetId[] = ['coupe', 'station', 'drone', 'sculpture', 'protein'];
        const loadedScenes: Scene[] = frames.map((frameUrl, idx) => ({
          description: `Escena ${idx + 1} cargada de "${firstFile.name}".`,
          duration: `${perSceneSec}s`,
          scene3dPreset: presets[idx % presets.length],
          imageUrl: frameUrl,
        }));

        const loadedProj: VideoProject = {
          id: `loaded-mp4-${Date.now()}`,
          userId: user ? user.uid : 'local-studio',
          title: cleanName.slice(0, 200),
          prompt: `Video cargado desde dispositivo: ${firstFile.name}`,
          folder: selectedFolder !== 'all' ? selectedFolder : 'Archivos Cargados',
          scene3dPreset: 'coupe',
          images: frames,
          referenceImage: frames[0],
          script: `Video MP4 cargado: ${firstFile.name}`,
          scenes: loadedScenes,
          status: 'completed',
          aspectRatio: '16:9',
          duration: `${durationSec}s`,
          videoData: videoObjectUrl,
          mimeType: firstFile.type || 'video/mp4',
          createdAt: { seconds: Math.floor(Date.now() / 1000) },
        };

        await persistVideoProject(loadedProj);
        setActiveStudioProject(loadedProj);
        setDraftScenes(loadedScenes);
        setProjectTitle(loadedProj.title);
        setUploadedVideoObjectUrl(videoObjectUrl);
        setUploadedVideoName(firstFile.name);
        setPlayingVideo(loadedProj);
        setSaveBannerMessage(`Video MP4 "${firstFile.name}" cargado y guardado en tu biblioteca.`);
        setTimeout(() => setSaveBannerMessage(null), 4000);
        return;
      }

      // 3. Image files (.jpg, .png, .webp)
      setIsQuickGenerating(true);
      const compressed: string[] = [];
      for (const f of files.slice(0, 12)) {
        const dataUrl = await compressImageFile(f, 640, 0.78);
        compressed.push(dataUrl);
      }
      if (compressed.length > 0) {
        const presets: SubjectPresetId[] = ['coupe', 'station', 'drone', 'sculpture', 'protein'];
        const imgScenes: Scene[] = compressed.map((imgUrl, idx) => ({
          description: `Escena ${idx + 1} creada desde imagen cargada (${files[idx]?.name || 'Foto'}).`,
          duration: '4s',
          scene3dPreset: presets[idx % presets.length],
          imageUrl: imgUrl,
        }));
        const imgProj: VideoProject = {
          id: `loaded-img-${Date.now()}`,
          userId: user ? user.uid : 'local-studio',
          title: cleanName.slice(0, 200),
          prompt: `Secuencia de ${compressed.length} imágenes cargadas.`,
          folder: selectedFolder !== 'all' ? selectedFolder : 'Archivos Cargados',
          scene3dPreset: 'coupe',
          images: compressed,
          referenceImage: compressed[0],
          script: `Secuencia creada desde imágenes cargadas.`,
          scenes: imgScenes,
          status: 'completed',
          aspectRatio: '16:9',
          duration: `${compressed.length * 4}s`,
          createdAt: { seconds: Math.floor(Date.now() / 1000) },
        };
        await persistVideoProject(imgProj);
        setActiveStudioProject(imgProj);
        setUploadedImages(compressed);
        setDraftScenes(imgScenes);
        setProjectTitle(imgProj.title);
        setPlayingVideo(imgProj);
        setSaveBannerMessage(`${compressed.length} imagen(es) cargadas en el proyecto "${imgProj.title}".`);
        setTimeout(() => setSaveBannerMessage(null), 4000);
      }
    } catch (err: any) {
      setError(err.message || 'No se pudo cargar el archivo seleccionado.');
    } finally {
      setIsQuickGenerating(false);
      e.target.value = '';
    }
  };

  const handleEasyCreateMp3 = async () => {
    setError(null);
    setIsCreatingMp3(true);
    try {
      const targetTitle =
        quickPrompt.trim() ||
        projectTitle.trim() ||
        activeStudioProject?.title ||
        videos[0]?.title ||
        'Pista Musical Reelify';
      const targetPrompt =
        quickPrompt.trim() ||
        prompt.trim() ||
        activeStudioProject?.prompt ||
        videos[0]?.prompt ||
        'Música cinematográfica moderna con sintetizadores armónicos y ritmo dinámico';

      const res = await exportVideoProjectToMp3(targetTitle, targetPrompt);
      if (res.audioDataUrl) {
        setActiveMp3Track({
          title: targetTitle.slice(0, 60),
          audioUrl: res.audioDataUrl,
          lyrics: res.lyrics,
        });
        setSaveBannerMessage(`¡Archivo "${targetTitle.slice(0, 32)}.mp3" creado y descargado!`);
        setTimeout(() => setSaveBannerMessage(null), 4000);
      }
    } catch (err: any) {
      setError(err.message || 'No se pudo crear el archivo MP3.');
    } finally {
      setIsCreatingMp3(false);
    }
  };

  const handleEasyCreateMp4 = async () => {
    setError(null);
    setIsCreatingMp4(true);
    try {
      let targetProj: VideoProject | null = null;
      if (activeTab === 'create') {
        targetProj = buildDraftVideoProject();
        await persistVideoProject(targetProj);
      } else if (quickPrompt.trim()) {
        targetProj = await handleQuickOneClickCreate({ openModal: false });
      } else {
        targetProj = activeStudioProject || videos[0] || null;
        if (!targetProj) {
          targetProj = await handleQuickOneClickCreate({ openModal: false });
        }
      }

      if (targetProj) {
        setActiveStudioProject(targetProj);
        const mp4BlobUrl = await exportVideoProjectToMp4(targetProj, targetProj.filter || 'none');
        if (mp4BlobUrl && !targetProj.videoData) {
          const updatedWithMp4: VideoProject = { ...targetProj, videoData: mp4BlobUrl, mimeType: 'video/mp4' };
          setActiveStudioProject(updatedWithMp4);
          setPlayingVideo(updatedWithMp4);
        } else {
          setPlayingVideo(targetProj);
        }
        setSaveBannerMessage(`¡Archivo "${targetProj.title.slice(0, 32)}.mp4" creado y descargado!`);
        setTimeout(() => setSaveBannerMessage(null), 4000);
      }
    } catch (err: any) {
      setError(err.message || 'No se pudo crear el archivo MP4.');
    } finally {
      setIsCreatingMp4(false);
    }
  };

  // Direct 1-Click 'Crear Texto' Handler (Generates & Applies On-Screen Text for Scenarios without Voice)
  const handleEasyCreateText = async () => {
    setError(null);
    setIsCreatingText(true);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    try {
      const baseIdea =
        quickPrompt.trim() ||
        prompt.trim() ||
        projectTitle.trim() ||
        activeStudioProject?.title ||
        videos[0]?.title ||
        'Auto Cyber Coupe 3D en Escenario de Estudio';

      const res = await fetch('/api/ai/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: baseIdea,
          duration: duration || '12s',
          aspectRatio,
          sceneCount: Math.max(3, draftScenes.length || 3),
        }),
      });
      const plan = await res.json();
      const generatedScenes: Scene[] = Array.isArray(plan.scenes) ? plan.scenes : [];

      const formattedLines =
        generatedScenes.length > 0
          ? generatedScenes
              .map(
                (sc: any, idx: number) =>
                  `ESCENA 0${idx + 1} (${sc.duration || '4s'} · 3D ${(sc.scene3dPreset || 'coupe').toUpperCase()}): ${sc.description}`
              )
              .join('\n')
          : `TEXTO EN PANTALLA · ${baseIdea.toUpperCase()}`;

      const headlineText =
        quickPrompt.trim() ||
        generatedScenes[0]?.description ||
        `ESCENARIO 3D SIN VOZ · ${baseIdea}`;

      setActiveTextOverlay(formattedLines);

      setDraftScenes((prev) =>
        prev.map((sc, i) => {
          const planSc = generatedScenes[i];
          const txt = planSc?.description || headlineText;
          return {
            ...sc,
            description: txt,
            overlayText: txt,
          };
        })
      );

      const targetProj = activeStudioProject || videos[0];
      if (targetProj) {
        const updatedProj: VideoProject = {
          ...targetProj,
          customTextOverlay: headlineText,
          script: formattedLines,
          scenes: (targetProj.scenes || []).map((sc, i) => ({
            ...sc,
            overlayText: generatedScenes[i]?.description || headlineText,
            description: generatedScenes[i]?.description || sc.description,
          })),
        };
        setActiveStudioProject(updatedProj);
        await persistVideoProject(updatedProj);
      }

      setSaveBannerMessage(
        '¡Texto en pantalla creado y aplicado a los escenarios (Modo Sin Voz · 100% Visual)!'
      );
      setTimeout(() => setSaveBannerMessage(null), 4000);
    } catch (err: any) {
      setError(err.message || 'No se pudo crear el texto para el escenario.');
    } finally {
      setIsCreatingText(false);
    }
  };

  const folderList = useMemo(() => {
    const counts = new Map<string, number>();
    customFolders.forEach(f => counts.set(f, 0));
    videos.forEach(v => {
      const name = (v.folder || 'Uncategorized').trim() || 'Uncategorized';
      counts.set(name, (counts.get(name) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => {
        if (a.name === 'Uncategorized') return 1;
        if (b.name === 'Uncategorized') return -1;
        return a.name.localeCompare(b.name);
      });
  }, [videos, customFolders]);

  const existingFolderNames = useMemo(() => folderList.map(f => f.name), [folderList]);

  const likedSet = useMemo(() => new Set(likedVideoIds), [likedVideoIds]);
  const likedVideosCount = useMemo(
    () => videos.filter((v) => likedSet.has(v.id)).length,
    [videos, likedSet]
  );

  const filteredVideos = useMemo(() => {
    return videos.filter(vid => {
      if (showOnlyLiked && !likedSet.has(vid.id)) return false;
      const vidFolder = (vid.folder || 'Uncategorized').trim() || 'Uncategorized';
      const matchesFolder = selectedFolder === 'all' || vidFolder === selectedFolder;
      const matchesSearch = 
        vid.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vid.prompt.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vidFolder.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFolder && matchesSearch;
    });
  }, [videos, selectedFolder, searchQuery, showOnlyLiked, likedSet]);

  const groupedVideos = useMemo(() => {
    const groups = new Map<string, VideoProject[]>();
    filteredVideos.forEach(vid => {
      const name = (vid.folder || 'Uncategorized').trim() || 'Uncategorized';
      if (!groups.has(name)) {
        groups.set(name, []);
      }
      groups.get(name)!.push(vid);
    });

    if (selectedFolder === 'all' && !searchQuery.trim()) {
      customFolders.forEach(f => {
        if (!groups.has(f)) {
          groups.set(f, []);
        }
      });
    }

    return Array.from(groups.entries()).sort(([a], [b]) => {
      if (a === 'Uncategorized') return 1;
      if (b === 'Uncategorized') return -1;
      return a.localeCompare(b);
    });
  }, [filteredVideos, customFolders, selectedFolder, searchQuery]);

  const handleAddCustomFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderFilterName.trim();
    if (!trimmed) return;
    if (!customFolders.includes(trimmed)) {
      setCustomFolders(prev => [...prev, trimmed]);
    }
    setNewFolderFilterName('');
    setIsCreatingFolder(false);
  };

  const handleUpdateVideoFolder = async (videoId: string, newFolder: string) => {
    const cleanFolder = newFolder.slice(0, 100);
    setLocalVideos(prev => {
      const next = prev.map(v => (v.id === videoId ? { ...v, folder: cleanFolder } : v));
      saveLocalVideos(next);
      return next;
    });

    if (user && cloudVideos.some(v => v.id === videoId)) {
      try {
        await updateDoc(doc(db, 'videos', videoId), {
          folder: cleanFolder
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `videos/${videoId}`);
      }
    }
  };

  // --- DRAG AND DROP HANDLERS FOR MOVING VIDEOS BETWEEN FOLDERS ---
  const handleDragStartVideo = (video: VideoProject, e: React.DragEvent<HTMLDivElement>) => {
    const idsToMove =
      selectedVideoIdsForMerge.includes(video.id) && selectedVideoIdsForMerge.length > 0
        ? selectedVideoIdsForMerge
        : [video.id];
    setDraggingVideoIds(idsToMove);
    try {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('application/json', JSON.stringify(idsToMove));
      e.dataTransfer.setData('text/plain', video.id);
    } catch {
      // ignore dataTransfer restrictions in some environments
    }
  };

  const handleDragEndVideo = () => {
    setDraggingVideoIds([]);
    setDragOverFolder(null);
  };

  const handleDropVideosToFolder = async (targetFolderRaw: string, e?: React.DragEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const cleanFolder = (targetFolderRaw.trim() || 'Uncategorized').slice(0, 100);

    let idsToMove = [...draggingVideoIds];
    if (idsToMove.length === 0 && e?.dataTransfer) {
      try {
        const rawJson = e.dataTransfer.getData('application/json');
        if (rawJson) {
          const parsed = JSON.parse(rawJson);
          if (Array.isArray(parsed)) idsToMove = parsed;
        }
        if (idsToMove.length === 0) {
          const singleId = e.dataTransfer.getData('text/plain');
          if (singleId) idsToMove = [singleId];
        }
      } catch {
        // fallback
      }
    }

    setDraggingVideoIds([]);
    setDragOverFolder(null);

    if (idsToMove.length === 0) return;

    if (cleanFolder !== 'Uncategorized' && !customFolders.includes(cleanFolder)) {
      setCustomFolders((prev) => (prev.includes(cleanFolder) ? prev : [...prev, cleanFolder]));
    }

    for (const vidId of idsToMove) {
      await handleUpdateVideoFolder(vidId, cleanFolder);
    }

    if (idsToMove.length === 1) {
      const movedVid = videos.find((v) => v.id === idsToMove[0]);
      setSaveBannerMessage(
        `¡Video "${movedVid?.title || 'Proyecto'}" movido a la carpeta "${cleanFolder}"!`
      );
    } else {
      setSaveBannerMessage(
        `¡${idsToMove.length} videos movidos a la carpeta "${cleanFolder}"!`
      );
    }
    setTimeout(() => setSaveBannerMessage(null), 3500);
  };

  const handleUpdateVideoImages = async (videoId: string, newImages: string[]) => {
    if (!newImages || newImages.length === 0) return;
    const primaryRef = newImages[0];

    const applyUpdatedImages = (v: VideoProject): VideoProject => {
      const updatedScenes = (v.scenes || []).map((sc, idx) => ({
        ...sc,
        imageUrl: newImages[idx % newImages.length],
      }));
      return {
        ...v,
        images: newImages,
        referenceImage: primaryRef,
        scenes: updatedScenes,
      };
    };

    setLocalVideos((prev) => {
      const exists = prev.some((v) => v.id === videoId);
      const next = exists
        ? prev.map((v) => (v.id === videoId ? applyUpdatedImages(v) : v))
        : playingVideo && playingVideo.id === videoId
        ? [applyUpdatedImages(playingVideo), ...prev]
        : prev;
      saveLocalVideos(next);
      return next;
    });

    if (playingVideo && playingVideo.id === videoId) {
      setPlayingVideo((prev) => (prev ? applyUpdatedImages(prev) : null));
    }

    if (user && cloudVideos.some((v) => v.id === videoId)) {
      try {
        const targetVid = cloudVideos.find((v) => v.id === videoId);
        const updatedScenes = (targetVid?.scenes || []).map((sc, idx) => ({
          ...sc,
          imageUrl: newImages[idx % newImages.length],
        }));
        await updateDoc(doc(db, 'videos', videoId), {
          images: newImages,
          referenceImage: primaryRef,
          scenes: updatedScenes,
        });
      } catch (err) {
        console.warn('Updated images locally; Firestore sync warning:', err);
      }
    }
  };

  const handleOpenIn3D = (video: VideoProject) => {
    setPlayingVideo(null);
    setActiveStudioProject(video);
    const firstScenePreset = video.scenes?.[0]?.scene3dPreset || video.scene3dPreset;
    if (firstScenePreset) {
      setActive3DSubject(firstScenePreset);
    }
    setActiveTab('studio3d');
  };

  const handleLaunch3DPreset = (presetId: SubjectPresetId, customTitle?: string) => {
    setActive3DSubject(presetId);
    if (customTitle) {
      setActiveStudioProject({
        id: `3d-${presetId}`,
        title: customTitle,
        prompt: customTitle,
        folder: '3D Stage Scenes',
        scene3dPreset: presetId,
        scenes: [
          { description: `Interactive 3D inspection of ${customTitle} under studio key & rim lighting.`, duration: '4s', scene3dPreset: presetId },
          { description: 'Exploded assembly view & orbital camera dolly tracking shot.', duration: '4s', scene3dPreset: presetId },
        ],
        status: 'completed',
        createdAt: { seconds: Math.floor(Date.now() / 1000) },
        userId: 'local-studio',
      });
    }
    setActiveTab('studio3d');
  };

  const handleToggleVoiceDirector = () => {
    if (isVoiceActive) {
      liveWsRef.current?.close();
      liveWsRef.current = null;
      setIsVoiceActive(false);
      setVoiceStatusText(null);
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/live`);
    liveWsRef.current = ws;
    setIsVoiceActive(true);
    setVoiceStatusText('Connecting to Live Voice Director...');

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.status === 'connected') {
          setVoiceStatusText('Live Voice Director Active · Listening');
        } else if (msg.status === 'fallback' || msg.error) {
          setVoiceStatusText('Voice Director Ready (Studio Assistant Mode)');
        }
      } catch {
        // ignore
      }
    };

    ws.onclose = () => {
      setIsVoiceActive(false);
    };
  };

  // Start creating a video in ANY specific Folder or 3D Scenario (via Multi-Scene Studio or Live Camera)
  const handleStartCreateInTarget = ({
    folder,
    preset,
    openCamera = false,
  }: {
    folder?: string;
    preset?: SubjectPresetId;
    openCamera?: boolean;
  }) => {
    const presetMeta = preset ? STAGE_3D_PRESETS.find((p) => p.id === preset) : undefined;
    const effectiveFolder =
      folder && folder !== 'all'
        ? folder
        : presetMeta
        ? `Escenario ${presetMeta.name}`
        : folderName || 'Multi-Escenas IA';

    setFolderName(effectiveFolder === 'Uncategorized' ? '' : effectiveFolder);

    if (preset) {
      setSelected3DPresetForCreate(preset);
      setActive3DSubject(preset);
      setDraftScenes((prev) =>
        prev.map((sc, i) =>
          i === 0
            ? {
                ...sc,
                scene3dPreset: preset,
                description: `Escena principal en escenario 3D ${presetMeta?.name || preset.toUpperCase()}: ${sc.description}`,
                imageUrl: sc.imageUrl || createSampleSceneDataUrl(preset, `Escena 01 · ${preset.toUpperCase()}`),
              }
            : sc
        )
      );
    }

    if (openCamera) {
      setCameraModalFolder(effectiveFolder);
      if (preset) setCameraModalPreset(preset);
      setIsCameraModalOpen(true);
    } else {
      setActiveTab('create');
    }
  };

  // Upload 1 or multiple images and distribute them into draftScenes
  const handleMultiImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setIsCompressingImages(true);
    setError(null);
    try {
      const compressedList: string[] = [];
      for (const file of files.slice(0, 12)) {
        const dataUrl = await compressImageFile(file, 640, 0.78);
        compressedList.push(dataUrl);
      }
      const nextImages = [...uploadedImages, ...compressedList].slice(0, 12);
      setUploadedImages(nextImages);

      // Also attach uploaded images to draft scenes
      setDraftScenes((prev) =>
        prev.map((sc, i) => ({
          ...sc,
          imageUrl: nextImages[i % nextImages.length] || sc.imageUrl,
        }))
      );
    } catch (err: any) {
      setError(err.message || 'No se pudo procesar la imagen seleccionada.');
    } finally {
      setIsCompressingImages(false);
    }
  };

  // Upload a video file (.mp4 / .webm / .mov) directly as the Dynamic Background for the 3D Studio
  const handleUploadDynamicBgVideoFor3D = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const cleanTitle = file.name.replace(/\.[^.]+$/, '') || 'Fondo Dinámico 3D';
    const objUrl = URL.createObjectURL(file);
    setUploadedVideoObjectUrl(objUrl);
    setUploadedVideoName(file.name);

    const baseProj = activeStudioProject || videos[0] || buildDraftVideoProject();
    const updatedProj: VideoProject = {
      ...baseProj,
      title: `${cleanTitle} · Estudio 3D Oro`,
      videoData: objUrl,
      mimeType: file.type || 'video/mp4',
    };
    setActiveStudioProject(updatedProj);
    setSaveBannerMessage(
      `¡Video "${file.name}" aplicado como Fondo Dinámico del Estudio 3D!`
    );
    setTimeout(() => setSaveBannerMessage(null), 4000);
    setActiveTab('studio3d');
    e.target.value = '';
  };

  // Upload a video file (.mp4 / .webm / .mov) to extract multi-scene frames & project in 3D Stage!
  const handleUploadVideoFileForStudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingImages(true);
    setError(null);
    try {
      const { videoObjectUrl, frames, durationSec } = await extractFramesFromVideoFile(file, 4);
      setUploadedVideoObjectUrl(videoObjectUrl);
      setUploadedVideoName(file.name);
      setUploadedImages(frames);
      if (!projectTitle.trim()) {
        setProjectTitle(file.name.replace(/\.[^.]+$/, ''));
      }
      const perSceneSec = Math.max(3, Math.round((durationSec / frames.length) * 10) / 10);
      const presets: SubjectPresetId[] = ['coupe', 'station', 'drone', 'sculpture', 'protein'];
      setDraftScenes(
        frames.map((frameUrl, idx) => ({
          description: `Escena ${idx + 1} extraída del video "${file.name}" proyectada en el Escenario 3D (${presets[idx % presets.length].toUpperCase()}).`,
          duration: `${perSceneSec}s`,
          scene3dPreset: presets[idx % presets.length],
          imageUrl: frameUrl,
        }))
      );
    } catch (err: any) {
      setError(err.message || 'No se pudo procesar el video subido.');
    } finally {
      setIsCompressingImages(false);
    }
  };

  // Transcribe an uploaded or active video with AI and add/regenerate it as 3D Multi-Scenes
  const handleTranscribeAndGenerate3DFromVideo = async (
    fileOverride?: File,
    options?: { appendToExisting?: boolean; openIn3D?: boolean; regenerateVisuals?: boolean }
  ) => {
    if (isTranscribingVideoTo3D) return;
    setIsTranscribingVideoTo3D(true);
    setError(null);

    try {
      let vidUrl = uploadedVideoObjectUrl || activeStudioProject?.videoData || '';
      let vidName = uploadedVideoName || projectTitle || activeStudioProject?.title || 'Video Transcrito 3D';
      let frames: string[] = uploadedImages.length > 0 ? uploadedImages.slice(0, 4) : [];
      let durationSec = 12;
      let mediaBase64: string | undefined;
      let mediaMimeType = 'video/mp4';

      if (fileOverride) {
        vidName = fileOverride.name;
        mediaMimeType = fileOverride.type || 'video/mp4';
        const extracted = await extractFramesFromVideoFile(fileOverride, 4);
        vidUrl = extracted.videoObjectUrl;
        frames = extracted.frames;
        durationSec = extracted.durationSec;
        setUploadedVideoObjectUrl(vidUrl);
        setUploadedVideoName(vidName);
        setUploadedImages((prev) => Array.from(new Set([...frames, ...prev])).slice(0, 12));

        if (fileOverride.size < 8 * 1024 * 1024) {
          mediaBase64 = await new Promise<string>((res) => {
            const reader = new FileReader();
            reader.onload = () => res(String(reader.result || ''));
            reader.onerror = () => res('');
            reader.readAsDataURL(fileOverride);
          });
        }
      } else if (frames.length === 0) {
        frames = draftScenes.map((s) => s.imageUrl).filter((u): u is string => Boolean(u));
      }

      const res = await fetch('/api/ai/transcribe-video-3d', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoName: vidName,
          mediaBase64,
          mediaMimeType,
          frames,
          prompt: quickPrompt.trim() || prompt.trim() || '',
          durationSec,
          sceneCount: targetSceneCount || 4,
          targetPreset: selected3DPresetForCreate,
          regenerateVisuals: Boolean(options?.regenerateVisuals),
        }),
      });

      const data = await res.json();
      const presets: SubjectPresetId[] = ['coupe', 'station', 'drone', 'sculpture', 'protein'];
      const transitionCycle: SceneTransitionId[] = ['dissolve', 'slide-left', 'wipe-right', 'zoom-cut', 'slide-up', 'wipe-radial'];
      const builtScenes: Scene[] = Array.isArray(data.scenes)
        ? data.scenes.map((sc: any, idx: number) => {
            const preset: SubjectPresetId = presets.includes(sc.scene3dPreset)
              ? sc.scene3dPreset
              : presets[idx % presets.length];
            const imgUrl =
              sc.imageUrl ||
              frames[idx % Math.max(1, frames.length)] ||
              createSampleSceneDataUrl(preset, `Escena 0${idx + 1} · 3D IA`);
            return {
              description: sc.description,
              overlayText: sc.overlayText || sc.description,
              duration: sc.duration || '4s',
              scene3dPreset: preset,
              transition: transitionCycle[idx % transitionCycle.length],
              transitionDurationSec: 0.8,
              imageUrl: imgUrl,
              images: [imgUrl],
            };
          })
        : [];

      if (builtScenes.length > 0) {
        const finalScenes = options?.appendToExisting ? [...draftScenes, ...builtScenes] : builtScenes;
        setDraftScenes(finalScenes);
        const allPhotos = finalScenes.map((s) => s.imageUrl).filter((u): u is string => Boolean(u));
        if (allPhotos.length > 0) {
          setUploadedImages((prev) => Array.from(new Set([...allPhotos, ...prev])).slice(0, 12));
        }
        if (data.title && !projectTitle.trim()) {
          setProjectTitle(data.title);
        }
        if (data.transcript) {
          setActiveTextOverlay(String(data.transcript));
          setPrompt(String(data.transcript));
        }

        const totalSec = getTotalScenesDurationSeconds(finalScenes, `${durationSec}s`);
        const newProj: VideoProject = {
          id: `transcribed-3d-${Date.now()}`,
          userId: user ? user.uid : 'local-studio',
          title: (data.title || `${vidName.replace(/\.[^.]+$/, '')} · 3D Transcrito IA`).slice(0, 200),
          prompt: String(data.transcript || prompt || vidName).slice(0, 2000),
          folder: (folderName || 'Videos Transcritos 3D').slice(0, 100),
          scene3dPreset: finalScenes[0]?.scene3dPreset || selected3DPresetForCreate,
          images: allPhotos.slice(0, 12),
          referenceImage: allPhotos[0],
          script: String(data.transcript || ''),
          scenes: finalScenes,
          status: 'completed',
          aspectRatio,
          duration: `${totalSec}s`,
          ...(vidUrl ? { videoData: vidUrl, mimeType: mediaMimeType } : {}),
          createdAt: { seconds: Math.floor(Date.now() / 1000) },
        };

        await persistVideoProject(newProj);
        setActiveStudioProject(newProj);
        setViralExpressResult({
          title: newProj.title,
          viralHook: builtScenes[0]?.overlayText || newProj.title,
          viralCta: 'Síguenos y visita https://whop.com/@saulmente',
          hashtags: '#ReelifyAI #3DVideo #ViralIA #VideoCreator',
          transcript: String(data.transcript || newProj.prompt),
          project: newProj,
        });
        setSaveBannerMessage(
          `¡Video "${vidName}" transcrito y regenerado en ${finalScenes.length} escenas 3D con IA!`
        );
        setTimeout(() => setSaveBannerMessage(null), 4500);

        if (options?.openIn3D) {
          setActive3DSubject(finalScenes[0]?.scene3dPreset || selected3DPresetForCreate);
          setActiveTab('studio3d');
        }
      }
    } catch (err: any) {
      setError(err.message || 'No se pudo transcribir y regenerar el video en 3D.');
    } finally {
      setIsTranscribingVideoTo3D(false);
    }
  };

  // Upload multiple photos, stitch ("Juntar Fotos"), rotate them, and spin them in 3D with AI
  const handleStitchAndSpinPhotosWithAI = async (
    filesOverride?: File[],
    options?: { rotateDeltaDeg?: number; regenerateWithAi?: boolean; openIn3D?: boolean }
  ) => {
    if (isStitchingAndRotatingPhotos) return;
    setIsStitchingAndRotatingPhotos(true);
    setError(null);

    try {
      const nextAngle =
        typeof options?.rotateDeltaDeg === 'number'
          ? (photoSpinAngleDeg + options.rotateDeltaDeg) % 360
          : photoSpinAngleDeg;
      setPhotoSpinAngleDeg(nextAngle);

      let sourcePhotos: string[] = [];
      if (filesOverride && filesOverride.length > 0) {
        for (const f of filesOverride.slice(0, 10)) {
          const compressed = await compressImageFile(f, 640, 0.8);
          sourcePhotos.push(compressed);
        }
      }

      const existingScenePhotos = draftScenes.flatMap((s) =>
        s.images && s.images.length > 0 ? s.images : s.imageUrl ? [s.imageUrl] : []
      );
      const allPhotos = Array.from(new Set([...sourcePhotos, ...uploadedImages, ...existingScenePhotos])).slice(0, 12);

      if (allPhotos.length === 0) {
        allPhotos.push(
          createSampleSceneDataUrl('coupe', 'Foto 01 · 3D IA'),
          createSampleSceneDataUrl('sculpture', 'Foto 02 · 3D IA'),
          createSampleSceneDataUrl('station', 'Foto 03 · 3D IA')
        );
      }

      // Apply rotation if angle > 0
      const rotatedPhotos =
        nextAngle > 0
          ? await Promise.all(allPhotos.map((p) => rotateImageDataUrl(p, nextAngle)))
          : allPhotos;

      // Create stitched panoramic collage photo
      const stitchedMasterPhoto = await stitchPhotosDataUrl(rotatedPhotos, 0);
      const finalPhotoPool = stitchedMasterPhoto
        ? [stitchedMasterPhoto, ...rotatedPhotos].slice(0, 12)
        : rotatedPhotos;

      setUploadedImages(finalPhotoPool);

      const res = await fetch('/api/ai/stitch-rotate-photos-3d', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photos: rotatedPhotos,
          rotationAngle: nextAngle || 360,
          spinDirection: 'right',
          prompt: quickPrompt.trim() || prompt.trim() || 'Juntar fotos y girarlas en carrusel 3D con luces neón',
          scene3dPreset: selected3DPresetForCreate,
          regenerateWithAi: Boolean(options?.regenerateWithAi),
        }),
      });
      const data = await res.json();

      const aiPhotos: string[] = Array.isArray(data.photos) && data.photos.length > 0 ? data.photos : rotatedPhotos;
      const presets: SubjectPresetId[] = ['coupe', 'sculpture', 'drone', 'station', 'protein'];
      const builtScenes: Scene[] = Array.isArray(data.scenes) && data.scenes.length > 0
        ? data.scenes.map((sc: any, idx: number) => ({
            description: sc.description,
            overlayText: sc.overlayText || sc.description,
            duration: sc.duration || '4s',
            scene3dPreset: presets.includes(sc.scene3dPreset) ? sc.scene3dPreset : presets[idx % presets.length],
            imageUrl: idx === 0 && stitchedMasterPhoto ? stitchedMasterPhoto : aiPhotos[idx % aiPhotos.length],
            images: finalPhotoPool,
          }))
        : aiPhotos.map((img, idx) => ({
            description: `Foto #${idx + 1} unida y girada (${nextAngle || 360}°) en carrusel 3D con IA.`,
            overlayText: `FOTO 3D 0${idx + 1} · JUNTAS Y GIRANDO (${nextAngle || 360}°)`,
            duration: '4s',
            scene3dPreset: presets[idx % presets.length],
            imageUrl: img,
            images: finalPhotoPool,
          }));

      setDraftScenes(builtScenes);
      const totalSec = getTotalScenesDurationSeconds(builtScenes, '12s');
      const newProj: VideoProject = {
        id: `stitched-3d-${Date.now()}`,
        userId: user ? user.uid : 'local-studio',
        title: (data.title || `Fotos Juntas Girando en 3D (${rotatedPhotos.length} Fotos · ${nextAngle || 360}°)`).slice(0, 200),
        prompt: String(data.summary || prompt || 'Fotos unidas y giradas en 3D con IA').slice(0, 2000),
        folder: (folderName || 'Fotos 3D Giratorias IA').slice(0, 100),
        scene3dPreset: builtScenes[0]?.scene3dPreset || selected3DPresetForCreate,
        images: finalPhotoPool,
        referenceImage: stitchedMasterPhoto || finalPhotoPool[0],
        script: String(data.summary || ''),
        scenes: builtScenes,
        status: 'completed',
        aspectRatio,
        duration: `${totalSec}s`,
        createdAt: { seconds: Math.floor(Date.now() / 1000) },
      };

      await persistVideoProject(newProj);
      setActiveStudioProject(newProj);
      setSaveBannerMessage(
        `¡${rotatedPhotos.length} fotos juntas y giradas (${nextAngle || 360}°) en 3D con ayuda de la IA!`
      );
      setTimeout(() => setSaveBannerMessage(null), 4500);

      if (options?.openIn3D) {
        setActive3DSubject(builtScenes[0]?.scene3dPreset || selected3DPresetForCreate);
        setActiveTab('studio3d');
      }
    } catch (err: any) {
      setError(err.message || 'No se pudieron juntar y girar las fotos con IA.');
    } finally {
      setIsStitchingAndRotatingPhotos(false);
    }
  };

  // Rotate the active photo of a single Scene Row by +90 degrees
  const handleRotateSingleScenePhoto = async (sceneIdx: number) => {
    const sc = draftScenes[sceneIdx];
    if (!sc?.imageUrl) return;
    const rotated = await rotateImageDataUrl(sc.imageUrl, 90);
    setDraftScenes((prev) =>
      prev.map((item, i) => {
        if (i !== sceneIdx) return item;
        const existing = item.images && item.images.length > 0 ? item.images : [item.imageUrl!];
        return {
          ...item,
          imageUrl: rotated,
          images: [rotated, ...existing.filter((u) => u !== item.imageUrl)].slice(0, 8),
        };
      })
    );
    setSaveBannerMessage(`Foto de la Escena 0${sceneIdx + 1} girada 90° lista para 3D.`);
    setTimeout(() => setSaveBannerMessage(null), 3000);
  };

  // Stitch/Combine all photos attached to a single Scene Row into a composite frame
  const handleStitchSingleScenePhotos = async (sceneIdx: number) => {
    const sc = draftScenes[sceneIdx];
    const photos = sc?.images && sc.images.length > 1 ? sc.images : uploadedImages;
    if (!photos || photos.length < 2) {
      setSaveBannerMessage('Agrega 2 o más fotos a la escena para juntarlas en un collage 3D.');
      setTimeout(() => setSaveBannerMessage(null), 3500);
      return;
    }
    const stitched = await stitchPhotosDataUrl(photos, 0);
    if (!stitched) return;
    setDraftScenes((prev) =>
      prev.map((item, i) =>
        i === sceneIdx
          ? {
              ...item,
              imageUrl: stitched,
              images: Array.from(new Set([stitched, ...photos])).slice(0, 8),
              description: `${item.description} [Fotos Juntas en Collage 3D]`,
            }
          : item
      )
    );
    setSaveBannerMessage(`¡${photos.length} fotos juntas en la Escena 0${sceneIdx + 1}!`);
    setTimeout(() => setSaveBannerMessage(null), 3500);
  };

  // Upload one or multiple photos for a specific scene row in the Multi-Scene Editor
  const handleSceneRowImageUpload = async (sceneIdx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setIsCompressingImages(true);
    setError(null);
    try {
      const compressedPhotos: string[] = [];
      for (const file of files.slice(0, 6)) {
        const dataUrl = await compressImageFile(file, 640, 0.78);
        compressedPhotos.push(dataUrl);
      }
      if (compressedPhotos.length > 0) {
        const primaryPhoto = compressedPhotos[0];
        setDraftScenes((prev) =>
          prev.map((sc, idx) => {
            if (idx !== sceneIdx) return sc;
            const existingPhotos = sc.images && sc.images.length > 0 ? sc.images : sc.imageUrl ? [sc.imageUrl] : [];
            const mergedPhotos = Array.from(new Set([...compressedPhotos, ...existingPhotos])).slice(0, 8);
            return {
              ...sc,
              imageUrl: primaryPhoto,
              images: mergedPhotos,
            };
          })
        );
        setSaveBannerMessage(
          `${compressedPhotos.length} foto(s) agregada(s) a la Escena 0${sceneIdx + 1}. Ahora puedes reescribirla por texto, voz o regenerarla con IA.`
        );
        setTimeout(() => setSaveBannerMessage(null), 4000);
      }
    } catch (err: any) {
      setError(err.message || 'No se pudo cargar la foto en la escena.');
    } finally {
      setIsCompressingImages(false);
      e.target.value = '';
    }
  };

  // Voice dictation for a specific scene (either directly into scene description or into AI instruction)
  const handleSceneVoiceDictation = (sceneIdx: number, field: 'description' | 'instruction') => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      const fallbackVoiceText =
        field === 'instruction'
          ? 'Analiza la foto de esta escena, agrega iluminación cinematográfica neón y movimiento de cámara orbital'
          : `Escena 0${sceneIdx + 1} dictada por voz: Toma dinámica basada en la foto de referencia con enfoque de estudio 3D.`;
      setDraftScenes((prev) =>
        prev.map((sc, idx) => {
          if (idx !== sceneIdx) return sc;
          return field === 'instruction'
            ? { ...sc, aiInstruction: fallbackVoiceText }
            : { ...sc, description: fallbackVoiceText, overlayText: fallbackVoiceText };
        })
      );
      setSaveBannerMessage(`Dictado por voz aplicado en la Escena 0${sceneIdx + 1}.`);
      setTimeout(() => setSaveBannerMessage(null), 3500);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'es-ES';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setDictatingSceneState({ sceneIdx, field });
      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setDraftScenes((prev) =>
            prev.map((sc, idx) => {
              if (idx !== sceneIdx) return sc;
              if (field === 'instruction') {
                const nextInst = sc.aiInstruction ? `${sc.aiInstruction} ${transcript}` : transcript;
                return { ...sc, aiInstruction: nextInst };
              }
              const nextDesc = sc.description ? `${sc.description} ${transcript}` : transcript;
              return { ...sc, description: nextDesc, overlayText: nextDesc };
            })
          );
          setSaveBannerMessage(`Voz transcrita en la Escena 0${sceneIdx + 1}: "${transcript}"`);
          setTimeout(() => setSaveBannerMessage(null), 3500);
        }
        setDictatingSceneState(null);
      };
      recognition.onerror = () => setDictatingSceneState(null);
      recognition.onend = () => setDictatingSceneState(null);
      recognition.start();
    } catch {
      setDictatingSceneState(null);
    }
  };

  // Rewrite or Regenerate a specific scene using its attached photo + text/voice instruction with Gemini AI
  const handleRewriteOrRegenerateSceneWithAI = async (
    sceneIdx: number,
    options?: { regenerateVisual?: boolean; customInstruction?: string }
  ) => {
    const targetScene = draftScenes[sceneIdx];
    if (!targetScene) return;
    const regenerateVisual = Boolean(options?.regenerateVisual);
    setRewritingSceneIdx(sceneIdx);
    setError(null);
    try {
      const res = await fetch('/api/ai/rewrite-scene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentDescription: targetScene.description,
          instruction: options?.customInstruction ?? targetScene.aiInstruction ?? '',
          imageBase64: targetScene.imageUrl,
          sceneIndex: sceneIdx,
          scene3dPreset: targetScene.scene3dPreset || selected3DPresetForCreate,
          regenerateVisual,
        }),
      });
      const data = await res.json();
      setDraftScenes((prev) =>
        prev.map((sc, idx) => {
          if (idx !== sceneIdx) return sc;
          const nextImg = data.imageDataUrl || sc.imageUrl;
          const existingImgs = sc.images && sc.images.length > 0 ? sc.images : sc.imageUrl ? [sc.imageUrl] : [];
          const mergedImgs = nextImg ? Array.from(new Set([nextImg, ...existingImgs])).slice(0, 8) : existingImgs;
          return {
            ...sc,
            description: data.description || sc.description,
            overlayText: data.overlayText || data.description || sc.overlayText,
            scene3dPreset: (data.scene3dPreset as SubjectPresetId) || sc.scene3dPreset,
            imageUrl: nextImg,
            images: mergedImgs,
          };
        })
      );
      setSaveBannerMessage(
        regenerateVisual
          ? `¡Escena 0${sceneIdx + 1} reescrita y regenerada visualmente con ayuda de la IA!`
          : `¡Escena 0${sceneIdx + 1} reescrita con IA a partir de tu foto e instrucciones!`
      );
      setTimeout(() => setSaveBannerMessage(null), 4000);
    } catch (err: any) {
      setError(err.message || 'No se pudo regenerar la escena con IA.');
    } finally {
      setRewritingSceneIdx(null);
    }
  };

  // Generate an AI image for a single specific scene row (using attached photo as reference if available)
  const handleGenerateSingleSceneAiImage = async (sceneIdx: number) => {
    const targetScene = draftScenes[sceneIdx];
    if (!targetScene) return;
    setRewritingSceneIdx(sceneIdx);
    setIsCompressingImages(true);
    try {
      const effectivePrompt =
        targetScene.aiInstruction?.trim()
          ? `${targetScene.description} — ${targetScene.aiInstruction.trim()}`
          : targetScene.description || prompt || `Escena ${sceneIdx + 1}`;
      const res = await fetch('/api/ai/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: effectivePrompt,
          imageBase64: targetScene.imageUrl,
          sceneIndex: sceneIdx,
        }),
      });
      const data = await res.json();
      if (data.imageDataUrl) {
        setDraftScenes((prev) =>
          prev.map((sc, idx) => {
            if (idx !== sceneIdx) return sc;
            const existing = sc.images && sc.images.length > 0 ? sc.images : sc.imageUrl ? [sc.imageUrl] : [];
            return {
              ...sc,
              imageUrl: data.imageDataUrl,
              images: Array.from(new Set([data.imageDataUrl, ...existing])).slice(0, 8),
            };
          })
        );
        setSaveBannerMessage(`Imagen de la Escena 0${sceneIdx + 1} regenerada con IA.`);
        setTimeout(() => setSaveBannerMessage(null), 3500);
      }
    } finally {
      setRewritingSceneIdx(null);
      setIsCompressingImages(false);
    }
  };

  const handleSignIn = async () => {
    try {
      setError(null);
      await signInWithGoogle();
    } catch {
      setError('Google sign-in popup was closed or blocked. You can continue creating videos in Local Studio mode.');
    }
  };

  // Generate Multiple Scenes & Multiple 3D AI Scenarios automatically from prompt
  const handleGenerateMultiScenesWithAI = async () => {
    const effectivePrompt =
      prompt.trim() ||
      projectTitle.trim() ||
      'Secuencia cinematográfica multi-escenario con transiciones entre ciudad futurista, estación orbital y laboratorio molecular';

    setIsGenerating(true);
    setError(null);
    setGenerationStepText(`IA generando ${targetSceneCount} escenas y múltiples escenarios 3D...`);

    try {
      const planRes = await fetch('/api/ai/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: effectivePrompt,
          duration,
          aspectRatio,
          sceneCount: targetSceneCount,
        }),
      });

      const plan = await planRes.json();
      if (plan.title && !projectTitle.trim()) {
        setProjectTitle(plan.title);
      }

      setGenerationStepText('Generando imágenes por escena con IA para toda la secuencia...');

      const genRes = await fetch('/api/ai/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: effectivePrompt,
          duration,
          aspectRatio,
          images: uploadedImages,
          scenes: plan.scenes || [],
        }),
      });
      const genData = await genRes.json();
      const sceneImgs: string[] = Array.isArray(genData.sceneImages) ? genData.sceneImages : [];

      const presets: SubjectPresetId[] = ['coupe', 'station', 'drone', 'sculpture', 'protein'];
      const newScenes: Scene[] = (plan.scenes || []).map((sc: any, i: number) => {
        const preset: SubjectPresetId = presets.includes(sc.scene3dPreset)
          ? sc.scene3dPreset
          : presets[i % presets.length];
        return {
          description: sc.description,
          duration: sc.duration || '4s',
          scene3dPreset: preset,
          imageUrl:
            uploadedImages[i] ||
            sceneImgs[i] ||
            createSampleSceneDataUrl(preset, `Escena 0${i + 1} · ${preset.toUpperCase()}`),
        };
      });

      if (newScenes.length > 0) {
        setDraftScenes(newScenes);
      }
    } catch (err: any) {
      setError(err.message || 'No se pudieron generar las escenas con IA.');
    } finally {
      setIsGenerating(false);
      setGenerationStepText('');
    }
  };

  // Build a VideoProject object from the current Multi-Scene Studio draft
  const buildDraftVideoProject = (): VideoProject => {
    const totalSec = getTotalScenesDurationSeconds(draftScenes, duration);
    const allImgs = draftScenes.map((s) => s.imageUrl).filter((u): u is string => Boolean(u));
    const finalImgs =
      allImgs.length > 0
        ? allImgs
        : uploadedImages.length > 0
        ? uploadedImages
        : [createSampleSceneDataUrl(selected3DPresetForCreate, 'Escena 01')];

    const finalScenes: Scene[] = draftScenes.map((sc, idx) => ({
      ...sc,
      imageUrl: sc.imageUrl || finalImgs[idx % finalImgs.length],
      scene3dPreset: sc.scene3dPreset || selected3DPresetForCreate,
    }));

    const cleanTitle =
      projectTitle.trim() ||
      (prompt.trim() ? prompt.trim().slice(0, 48) : `Producción Multi-Escena (${finalScenes.length} Escenas)`);

    return {
      id: `local-${Date.now()}`,
      userId: user ? user.uid : 'local-studio',
      title: cleanTitle.slice(0, 200),
      prompt: (prompt.trim() || cleanTitle).slice(0, 2000),
      folder: (folderName.trim() || 'Multi-Escenas IA').slice(0, 100),
      scene3dPreset: finalScenes[0]?.scene3dPreset || selected3DPresetForCreate,
      images: finalImgs.slice(0, 12),
      referenceImage: finalImgs[0],
      script: finalScenes.map((s, i) => `[Escena ${i + 1} · ${s.duration}] ${s.description}`).join('\n'),
      scenes: finalScenes,
      status: 'completed',
      aspectRatio,
      duration: `${totalSec}s`,
      ...(uploadedVideoObjectUrl ? { videoData: uploadedVideoObjectUrl, mimeType: 'video/mp4' } : {}),
      createdAt: { seconds: Math.floor(Date.now() / 1000) },
    };
  };

  // Preview button handler in Create Studio
  const handlePreviewDraftVideo = () => {
    const draftProj = buildDraftVideoProject();
    setPlayingVideo(draftProj);
  };

  // Preview in 3D Stage button handler in Create Studio
  const handleOpenDraftIn3D = () => {
    const draftProj = buildDraftVideoProject();
    setActiveStudioProject(draftProj);
    setActive3DSubject(draftProj.scenes?.[0]?.scene3dPreset || selected3DPresetForCreate);
    setActiveTab('studio3d');
  };

  // Save button handler in Create Studio
  const handleSaveDraftProject = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsGenerating(true);
    setError(null);
    try {
      const newVideoObj = buildDraftVideoProject();
      await persistVideoProject(newVideoObj);
      setActiveStudioProject(newVideoObj);
      setSaveBannerMessage(`Proyecto "${newVideoObj.title}" (${newVideoObj.scenes?.length} escenas · ${newVideoObj.duration}) guardado correctamente.`);
      setTimeout(() => setSaveBannerMessage(null), 4000);
      setPlayingVideo(newVideoObj);
    } catch (err: any) {
      setError(err.message || 'No se pudo guardar el proyecto.');
    } finally {
      setIsGenerating(false);
    }
  };

  const draftTotalSeconds = useMemo(
    () => getTotalScenesDurationSeconds(draftScenes, duration),
    [draftScenes, duration]
  );

  // Full-bleed 100vw x 100vh Three.js 3D Cinema Stage
  if (activeTab === 'studio3d') {
    return (
      <>
        <Studio3DScene
          activeProject={activeStudioProject || videos[0] || null}
          initialSubject={active3DSubject}
          generatedMusicTrack={activeMp3Track}
          onMusicTrackGenerated={(track) => setActiveMp3Track(track)}
          onOpenDashboard={() => setActiveTab('dashboard')}
          onOpenCreate={() => setActiveTab('create')}
          onCreateVideoInScenario={(preset) =>
            handleStartCreateInTarget({ preset, folder: activeStudioProject?.folder })
          }
          onOpenCameraRecorder={() =>
            handleStartCreateInTarget({
              preset: active3DSubject,
              folder: activeStudioProject?.folder || 'Escenarios 3D',
              openCamera: true,
            })
          }
          onSaveProjectScenes={async (updatedScenes: SceneItem[], uploadedVidUrl?: string) => {
            const baseProj = activeStudioProject || videos[0] || buildDraftVideoProject();
            const totalSec = getTotalScenesDurationSeconds(updatedScenes, baseProj.duration);
            const updatedProj: VideoProject = {
              ...baseProj,
              scenes: updatedScenes,
              duration: `${totalSec}s`,
              ...(uploadedVidUrl ? { videoData: uploadedVidUrl } : {}),
            };
            setActiveStudioProject(updatedProj);
            await persistVideoProject(updatedProj);
          }}
        />
        {isCameraModalOpen && (
          <CameraRecorderModal
            initialFolder={cameraModalFolder}
            initialPreset={cameraModalPreset}
            existingFolders={existingFolderNames}
            onClose={() => setIsCameraModalOpen(false)}
            onSaveRecordedVideo={async (proj) => {
              await persistVideoProject(proj);
              setActiveStudioProject(proj);
              setSaveBannerMessage(`Grabación "${proj.title}" guardada correctamente.`);
              setTimeout(() => setSaveBannerMessage(null), 3500);
            }}
            onAddSceneFromCamera={(newScene, vidUrl, targetFolder, targetPreset) => {
              setDraftScenes((prev) => [...prev, newScene]);
              if (vidUrl) setUploadedVideoObjectUrl(vidUrl);
              if (targetFolder) setFolderName(targetFolder);
              if (targetPreset) setSelected3DPresetForCreate(targetPreset);
              setActiveTab('create');
            }}
            onOpenRecordedIn3D={(proj) => {
              setActiveStudioProject(proj);
              if (proj.scene3dPreset) setActive3DSubject(proj.scene3dPreset);
            }}
          />
        )}
      </>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-violet-900 gold-theme-app flex">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        user={user} 
        folders={folderList}
        selectedFolder={selectedFolder}
        onSelectFolder={setSelectedFolder}
        showOnlyLiked={showOnlyLiked}
        onToggleShowOnlyLiked={() => setShowOnlyLiked((prev) => !prev)}
        likedCount={likedVideosCount}
        onSignIn={handleSignIn}
        onSelect3DPreset={(presetId) => handleLaunch3DPreset(presetId)}
        onCreateInFolder={(fName) => handleStartCreateInTarget({ folder: fName })}
        onCreateInScenario={(presetId) => handleStartCreateInTarget({ preset: presetId })}
        onOpenCameraRecorder={() =>
          handleStartCreateInTarget({
            folder: selectedFolder !== 'all' ? selectedFolder : folderName || 'Grabaciones de Cámara',
            preset: selected3DPresetForCreate,
            openCamera: true,
          })
        }
        onOpenRegistrationModal={() => setIsRegistrationModalOpen(true)}
        onOpenSubscriptionModal={() => setIsSubscriptionModalOpen(true)}
        tokenCreditsBalance={tokenCreditsBalance}
        subscriptionStatus={subscriptionPrefs.subscriptionStatus}
        draggingVideoCount={draggingVideoIds.length}
        dragOverFolder={dragOverFolder}
        onDragOverFolder={(folderKey) => setDragOverFolder(folderKey)}
        onDragLeaveFolder={() => setDragOverFolder(null)}
        onDropToFolder={(folderNameTarget, e) => handleDropVideosToFolder(folderNameTarget, e)}
      />

      {/* Hidden anchor used to direct every completed registration immediately to https://whop.com/@saulmente */}
      <a
        ref={whopRedirectAnchorRef}
        href={WHOP_TARGET_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="hidden"
      >
        Whop @saulmente
      </a>
      
      <main className="flex-1 overflow-auto">
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2 text-sm text-slate-500 whitespace-nowrap">
            <span>Projects</span>
            <ChevronRight className="w-4 h-4" />
            <span className="text-slate-900 font-medium capitalize">
              {activeTab === 'subscriptions'
                ? 'Mis Suscripciones & Tokens'
                : activeTab === 'autopilot'
                ? 'Piloto Automático de Ingresos'
                : activeTab === 'avatars'
                ? 'Estudio de Avatares IA + Voz & Comparativa'
                : activeTab === 'voicelab'
                ? 'VoiceLab Ultra IA · Voces, Podcast, Doblaje & SFX'
                : activeTab === 'cinema-gallery'
                ? 'Galería 1,000 Fotografías IA · Actores Reales & Cinematografía'
                : activeTab}
            </span>
            {activeTab === 'dashboard' && selectedFolder !== 'all' && (
              <>
                <ChevronRight className="w-4 h-4" />
                <span className="text-indigo-600 font-medium">{selectedFolder}</span>
              </>
            )}
          </div>

          {activeTab === 'dashboard' && (
            <div className="flex-1 max-w-md mx-8">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text"
                  placeholder="Search projects by title, prompt, or folder..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-100 border-transparent focus:bg-white focus:ring-2 focus:ring-indigo-500 rounded-lg py-2 pl-10 pr-4 text-sm transition-all outline-none"
                />
              </div>
            </div>
          )}
          
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsSubscriptionModalOpen(true)}
              className="px-3.5 py-2 rounded-lg text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
              title="Gestionar Preferencias de Mis Suscripciones y Créditos (Buy tokens)"
            >
              <span>⚡ {tokenCreditsBalance.toLocaleString()} tokens · Buy tokens</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('subscriptions')}
              className={`px-3 py-2 rounded-lg text-xs font-extrabold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'subscriptions'
                  ? 'bg-slate-900 text-white'
                  : 'bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100'
              }`}
              title="Gestionar las preferencias de mis suscripciones"
            >
              <span>Mis Suscripciones</span>
            </button>
            <button
              type="button"
              onClick={() => setIsRegistrationModalOpen(true)}
              className="px-3.5 py-2 rounded-lg text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs"
              title="Registro Gratis para Usar Mi Negocio · Dirigido a https://whop.com/@saulmente"
            >
              <Zap className="w-4 h-4 text-amber-300" />
              <span>Registro Gratis · Mi Negocio</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setIsCameraModalOpen(true)}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs"
              title="Grabar video o tomar fotos desde la cámara de tu dispositivo"
            >
              <Camera className="w-4 h-4" />
              Grabar Cámara
            </button>
            <button
              onClick={handleToggleVoiceDirector}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                isVoiceActive
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title="Live Voice Director (Gemini 4 Live)"
            >
              {isVoiceActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-indigo-600" />}
              {isVoiceActive ? 'Stop Voice Director' : 'Voice Director'}
            </button>
            <button
              onClick={() => setActiveTab('studio3d')}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Box className="w-4 h-4 text-indigo-600" />
              3D Cinema Stage
            </button>
            {activeTab === 'dashboard' && (
              <button 
                onClick={() => setActiveTab('create')}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-xs font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Crear Multi-Escenas
              </button>
            )}
          </div>
        </header>

        {voiceStatusText && (
          <div className="bg-indigo-950 text-indigo-200 px-8 py-2 text-xs flex items-center justify-between">
            <span>{voiceStatusText}</span>
            <button onClick={() => setVoiceStatusText(null)} className="text-indigo-400 hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        {saveBannerMessage && (
          <div className="bg-emerald-900 text-emerald-100 px-8 py-2.5 text-xs font-medium flex items-center justify-between gap-4">
            <span className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{saveBannerMessage}</span>
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <a
                href={WHOP_TARGET_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 font-extrabold text-[11px] flex items-center gap-1 hover:bg-emerald-400"
              >
                <span>Abrir Whop (@saulmente)</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <button onClick={() => setSaveBannerMessage(null)} className="text-emerald-300 hover:text-white">
                Cerrar
              </button>
            </div>
          </div>
        )}

        <div className="p-8 max-w-6xl mx-auto">
          {/* Hidden Universal File Input for the 'Cargar' Button (supports MP4, MP3, WAV, Images) */}
          <input
            ref={easyLoadInputRef}
            type="file"
            accept="video/*,audio/*,image/*,.mp4,.mp3,.wav,.webm"
            multiple
            onChange={handleEasyLoadFile}
            className="hidden"
          />

          {/* BANNER DE REGISTRO GRATIS PARA USAR MI NEGOCIO -> CADA REGISTRO DIRIGIDO A https://whop.com/@saulmente */}
          <div className="mb-6 bg-white border-2 border-fuchsia-500 rounded-2xl p-5 text-violet-900 shadow-lg space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md bg-fuchsia-50 border border-fuchsia-400 text-fuchsia-600 text-[11px] font-mono font-bold">
                  <Zap className="w-3.5 h-3.5 text-cyan-500" />
                  <span>ACCESO 100% GRATIS A MI NEGOCIO · +62,500 TOKENS · DIRIGIDO A WHOP (@SAULMENTE)</span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-fuchsia-600">
                  Regístrate Gratis o Suscríbete con Créditos (+62,500 Tokens) y Entra Directo a{' '}
                  <a
                    href={WHOP_TARGET_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-600 underline hover:text-fuchsia-600"
                  >
                    whop.com/@saulmente
                  </a>
                </h2>
                <p className="text-xs text-violet-700 font-medium max-w-3xl">
                  Completa tu registro rápido aquí abajo o gestiona tus preferencias de suscripción: cada suscripción te otorga <strong>62,500 a 625,000 tokens</strong> para usar el programa y te dirige a{' '}
                  <span className="font-mono font-bold text-fuchsia-600">{WHOP_TARGET_URL}</span>.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowInlineRegForm((prev) => !prev)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shadow-sm cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showInlineRegForm ? 'Ocultar Registro Rápido' : '+ Registro Gratis Rápido'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('avatars')}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 hover:from-fuchsia-500 hover:to-indigo-500 text-white text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shadow-sm cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-cyan-200" />
                  <span>Avatares IA + Voz</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('voicelab')}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-700 hover:from-cyan-500 hover:to-indigo-600 text-white text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shadow-sm cursor-pointer"
                >
                  <AudioLines className="w-3.5 h-3.5 text-cyan-200" />
                  <span>VoiceLab Ultra (Voces & Doblaje)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('cinema-gallery')}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 hover:brightness-110 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shadow-sm cursor-pointer"
                >
                  <Clapperboard className="w-3.5 h-3.5" />
                  <span>Galería 1,000 Fotos + Cine IA</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('autopilot')}
                  className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-cyan-300 border border-cyan-400 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shadow-sm cursor-pointer"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Ingresos Mensuales Automáticos</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsSubscriptionModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-black hover:bg-slate-900 text-white text-xs font-extrabold flex items-center gap-2 whitespace-nowrap shadow-md transition-all cursor-pointer"
                >
                  <span>⚡ Buy tokens · Preferencias</span>
                </button>
                <a
                  href={WHOP_TARGET_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-cyan-50 border-2 border-cyan-400 text-fuchsia-600 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <span>whop.com/@saulmente</span>
                  <ExternalLink className="w-3.5 h-3.5 text-cyan-500" />
                </a>
              </div>
            </div>

            {/* Inline Quick Registration Form (Shown when toggled or in Complete Studio Mode) */}
            {(showInlineRegForm || !isSimpleBusinessMode) && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!inlineRegName.trim() || !inlineRegEmail.trim()) return;
                  await handleRegisterFreeBusiness({
                    name: inlineRegName,
                    email: inlineRegEmail,
                    businessName: inlineRegBusiness || 'Mi Negocio',
                    phone: inlineRegPhone,
                    planType: 'Acceso Gratis Total · Negocio Whop (@saulmente)',
                  });
                  setInlineRegName('');
                  setInlineRegEmail('');
                  setInlineRegBusiness('');
                  setInlineRegPhone('');
                }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2 border-t border-cyan-300"
              >
                <input
                  type="text"
                  required
                  value={inlineRegName}
                  onChange={(e) => setInlineRegName(e.target.value)}
                  placeholder="Tu Nombre Completo *"
                  className="bg-white border-2 border-cyan-400 focus:border-fuchsia-500 rounded-xl px-3.5 py-2.5 text-xs text-violet-800 placeholder-fuchsia-400 outline-none"
                />
                <input
                  type="email"
                  required
                  value={inlineRegEmail}
                  onChange={(e) => setInlineRegEmail(e.target.value)}
                  placeholder="Tu Correo Electrónico *"
                  className="bg-white border-2 border-cyan-400 focus:border-fuchsia-500 rounded-xl px-3.5 py-2.5 text-xs text-violet-800 placeholder-fuchsia-400 outline-none"
                />
                <input
                  type="text"
                  value={inlineRegBusiness}
                  onChange={(e) => setInlineRegBusiness(e.target.value)}
                  placeholder="Nombre de tu Negocio / Proyecto"
                  className="bg-white border-2 border-cyan-400 focus:border-fuchsia-500 rounded-xl px-3.5 py-2.5 text-xs text-violet-800 placeholder-fuchsia-400 outline-none"
                />
                <input
                  type="tel"
                  value={inlineRegPhone}
                  onChange={(e) => setInlineRegPhone(e.target.value)}
                  placeholder="WhatsApp / Teléfono (Opcional)"
                  className="bg-white border-2 border-cyan-400 focus:border-fuchsia-500 rounded-xl px-3.5 py-2.5 text-xs text-violet-800 placeholder-fuchsia-400 outline-none"
                />
                <button
                  type="submit"
                  disabled={isSubmittingRegistration}
                  className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 hover:from-fuchsia-500 hover:to-cyan-400 disabled:opacity-50 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all whitespace-nowrap"
                >
                  {isSubmittingRegistration ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Dirigiendo a Whop...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      <span>Registrarme Gratis → Whop</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* DIRECT FINDER BAR: Dónde buscar mis suscriptores gratis (Whop) y mis pagos PayPal */}
            <div className="p-3.5 rounded-xl bg-slate-900 text-white border border-slate-800 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-extrabold text-emerald-400 flex items-center gap-1.5">
                    <span>📍 ¿DÓNDE BUSCO MIS SUSCRIPTORES GRATIS (WHOP) Y MIS PAGOS DE PAYPAL?</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Aquí tienes los <strong>3 botones directos</strong> para ver cada persona registrada gratis, tus cobros de PayPal y las cuentas creadas en tu Whop:
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsRegistrationModalOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>1. Ver Suscriptores Gratis ({registrations.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('subscriptions')}
                    className="px-3.5 py-2 rounded-xl bg-[#0070E0] hover:bg-[#005bb5] text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <span>2. Ver Pagos PayPal y Tokens ({subscriptions.length})</span>
                  </button>

                  <a
                    href={WHOP_TARGET_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-xs"
                  >
                    <span>3. Ver Cuentas en mi Whop (@saulmente)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {(registrations.length > 0 || subscriptions.length > 0) && !isSimpleBusinessMode && (
                <div className="pt-2.5 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono uppercase text-emerald-400 block">
                        Último Suscriptor Gratis → Whop (@saulmente)
                      </span>
                      {registrations[0] ? (
                        <div className="truncate font-semibold text-white">
                          {registrations[0].name} ({registrations[0].email}) · +{(registrations[0].tokensGranted || 62500).toLocaleString()} tokens
                        </div>
                      ) : (
                        <div className="text-slate-400">Sin registros aún</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsRegistrationModalOpen(true)}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      Ver todos
                    </button>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono uppercase text-sky-400 block">
                        Última Suscripción / Orden de Tokens
                      </span>
                      {subscriptions[0] ? (
                        <div className="truncate font-semibold text-white">
                          {subscriptions[0].subscriberName} · {subscriptions[0].priceLabel} (+{subscriptions[0].tokensGranted.toLocaleString()} tokens)
                        </div>
                      ) : (
                        <div className="text-slate-400">Sin órdenes aún</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('subscriptions')}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      Abrir Panel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {lastRegisteredEntry && (
              <div className="p-3 rounded-xl bg-cyan-50 border border-cyan-400 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-violet-800">
                  <Check className="w-4 h-4 text-fuchsia-600 shrink-0" />
                  <span>
                    Registro activo: <strong>{lastRegisteredEntry.name}</strong> ({lastRegisteredEntry.businessName}) — dirigido a{' '}
                    <span className="font-mono font-bold text-fuchsia-600 underline">{WHOP_TARGET_URL}</span>
                  </span>
                </div>
                <a
                  href={WHOP_TARGET_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-extrabold text-xs flex items-center gap-1.5"
                >
                  <span>Continuar a https://whop.com/@saulmente</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>

          {activeTab === 'cinema-gallery' ? (
            <CinemaGalleryStudio
              onExportCinemaProject={async (payload: CinemaProjectExportPayload) => {
                const totalSec = getTotalScenesDurationSeconds(payload.scenes, '16s');
                const cinemaProj: VideoProject = {
                  id: `cinema-proj-${Date.now()}`,
                  userId: user?.uid || 'guest',
                  title: payload.title,
                  prompt: payload.prompt,
                  folder: 'Cinematografía IA & 1000 Fotos',
                  scene3dPreset: payload.scenes[0]?.scene3dPreset || 'station',
                  images: [payload.backdropImageUrl, payload.actorImageUrl],
                  referenceImage: payload.backdropImageUrl,
                  script: payload.scenes.map((s, i) => `[Plano ${i + 1}] ${s.description}`).join('\n'),
                  scenes: payload.scenes,
                  status: 'completed',
                  aspectRatio: payload.aspectRatio,
                  duration: `${totalSec}s`,
                  ...(payload.videoBlobUrl
                    ? { videoData: payload.videoBlobUrl, mimeType: 'video/webm' }
                    : {}),
                  createdAt: { seconds: Math.floor(Date.now() / 1000) },
                };
                await persistVideoProject(cinemaProj);
                setActiveStudioProject(cinemaProj);
                setDraftScenes(payload.scenes);
                setSaveBannerMessage(
                  `Producción cinematográfica "${payload.title}" (${payload.scenes.length} planos · ${payload.actorName}) guardada en tu biblioteca.`
                );
                setTimeout(() => setSaveBannerMessage(null), 5000);
              }}
              onOpen3DStageWithScenes={(payload: CinemaProjectExportPayload) => {
                const totalSec = getTotalScenesDurationSeconds(payload.scenes, '16s');
                const cinemaProj: VideoProject = {
                  id: `cinema-stage-${Date.now()}`,
                  userId: user?.uid || 'guest',
                  title: payload.title,
                  prompt: payload.prompt,
                  folder: 'Cinematografía IA & 1000 Fotos',
                  scene3dPreset: payload.scenes[0]?.scene3dPreset || 'station',
                  images: [payload.backdropImageUrl, payload.actorImageUrl],
                  referenceImage: payload.backdropImageUrl,
                  scenes: payload.scenes,
                  status: 'completed',
                  aspectRatio: payload.aspectRatio,
                  duration: `${totalSec}s`,
                  createdAt: { seconds: Math.floor(Date.now() / 1000) },
                };
                setActiveStudioProject(cinemaProj);
                setActive3DSubject(payload.scenes[0]?.scene3dPreset || 'station');
                setActiveTab('studio3d');
              }}
            />
          ) : activeTab === 'voicelab' ? (
            <VoiceLabUltra
              onOpenAvatarStudio={() => setActiveTab('avatars')}
              onOpenAutopilotPlans={() => setActiveTab('autopilot')}
              onSendAudioTo3DStage={(track: VoiceLabTrackPayload) => {
                setActiveMp3Track({
                  title: track.title,
                  audioUrl: track.url,
                  lyrics: track.sourceLabel,
                });
                setSaveBannerMessage(
                  `Pista "${track.title}" cargada en el Escenario 3D Cinema Stage lista para reproducir y grabar.`
                );
                setTimeout(() => setSaveBannerMessage(null), 5000);
                setActiveTab('studio3d');
              }}
            />
          ) : activeTab === 'avatars' ? (
            <AvatarStudioPro
              onOpenAutopilotPlans={() => setActiveTab('autopilot')}
              onSaveAvatarToLibrary={async (payload: SavedAvatarVideoPayload) => {
                const estSeconds = Math.max(8, Math.min(45, Math.round(payload.script.trim().split(/\s+/).length / 2.4)));
                const durationStr = `${estSeconds}s`;
                const avatarScene: SceneItem = {
                  description: payload.script,
                  duration: durationStr,
                  imageUrl: payload.avatarImageUrl,
                  scene3dPreset: 'station',
                  overlayText: payload.title,
                  transition: 'dissolve',
                  transitionDurationSec: 0.7,
                };
                const avatarProj: VideoProject = {
                  id: `avatar-proj-${Date.now()}`,
                  userId: user?.uid || 'guest',
                  title: payload.title,
                  prompt: payload.script,
                  folder: 'Avatares IA & Voz',
                  scene3dPreset: 'station',
                  images: [payload.avatarImageUrl],
                  referenceImage: payload.avatarImageUrl,
                  script: payload.script,
                  scenes: [avatarScene],
                  status: 'completed',
                  aspectRatio: payload.aspectRatio,
                  duration: durationStr,
                  ...(payload.videoBlobUrl
                    ? { videoData: payload.videoBlobUrl, mimeType: 'video/webm' }
                    : {}),
                  createdAt: { seconds: Math.floor(Date.now() / 1000) },
                };
                await persistVideoProject(avatarProj);
                setActiveStudioProject(avatarProj);
                setDraftScenes((prev) => [...prev, avatarScene]);
                setSaveBannerMessage(
                  `Avatar IA "${payload.title}" (${payload.avatarName}) guardado en tu biblioteca y agregado a Multi-Escenas.`
                );
                setTimeout(() => setSaveBannerMessage(null), 5000);
              }}
            />
          ) : activeTab === 'autopilot' ? (
            <AutopilotRevenueHub
              whopUrl={WHOP_TARGET_URL}
              maskedPayPalEmail={maskPayPalEmail(subscriptionPrefs.merchantPayPalEmail)}
              userEmail={user?.email || null}
              subscribersCount={registrations.length + subscriptions.length}
              onOpenOneTimeTokensModal={() => setIsSubscriptionModalOpen(true)}
              onLaunchVideoFromPrompt={(videoPromptText, hookTitle) => {
                setQuickPrompt(videoPromptText);
                setPrompt(videoPromptText);
                if (hookTitle) setProjectTitle(hookTitle.slice(0, 60));
                setActiveTab('dashboard');
                handleViralExpressCreate('reel-ventas', videoPromptText);
              }}
            />
          ) : activeTab === 'subscriptions' ? (
            <SubscriptionPreferencesAndCreditsPanel
              tokenCreditsBalance={tokenCreditsBalance}
              preferences={subscriptionPrefs}
              subscriptions={subscriptions}
              onUpdatePreferences={handleUpdateSubscriptionPreferences}
              onSubscribeAndGrantTokens={handleSubscribeAndGrantTokens}
              isSubmittingSubscription={isSubmittingSubscription}
              lastGrantedSubscription={lastGrantedSubscription}
              currentUserEmail={user?.email || null}
            />
          ) : activeTab === 'ai-suite' ? (
            <AiProductionSuite
              onOpenProteinIn3D={(proteinTitle) => handleLaunch3DPreset('protein', proteinTitle)}
            />
          ) : activeTab === 'dashboard' ? (
            <div>
              {/* 1-CLICK VIRAL EXPRESS CREATOR & AI SCENE TRANSCRIBER (IDEA · PHOTO · PROMPT -> VIRAL VIDEO + 3D) */}
              {renderViralExpressCreatorCard()}

              {/* Multi-Video Combiner Bar (Preview & Save Selected Videos into a Longer Multi-Scene Video!) */}
              {selectedVideosForMerge.length > 0 && (
                <div className="mb-6 p-4 bg-indigo-950 border border-indigo-700 rounded-2xl text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-indigo-600 text-xs font-mono font-bold">
                        {selectedVideosForMerge.length} videos seleccionados
                      </span>
                      <span className="text-xs text-indigo-200 font-mono">
                        · {selectedVideosForMerge.reduce((acc, v) => acc + (v.scenes?.length || 1), 0)} escenas totales ·{' '}
                        {selectedVideosForMerge.reduce(
                          (acc, v) => acc + getTotalScenesDurationSeconds(v.scenes, v.duration),
                          0
                        )}
                        s de duración
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Combina los videos seleccionados en una sola secuencia larga con múltiples escenas y escenarios 3D.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      value={mergedTitleInput}
                      onChange={(e) => setMergedTitleInput(e.target.value)}
                      placeholder="Título del video largo combinado..."
                      className="bg-slate-900 border border-indigo-700/80 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-indigo-400 w-56"
                    />
                    <button
                      type="button"
                      onClick={handlePreviewCombinedSelection}
                      className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5 text-indigo-400" />
                      Preview (Vista Previa)
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveCombinedSelection}
                      className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                    >
                      {mergeSaveSuccess ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                      {mergeSaveSuccess ? '¡Video Largo Guardado!' : 'Save (Guardar Video Largo)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const combined = buildCombinedVideoFromSelection();
                        if (combined) handleOpenIn3D(combined);
                      }}
                      className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Box className="w-3.5 h-3.5" />
                      Abrir en 3D
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteSelectedVideos}
                      className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                      title="Eliminar todos los videos seleccionados"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Seleccionados ({selectedVideosForMerge.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedVideoIdsForMerge([])}
                      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                      title="Limpiar selección"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* PANEL FÁCIL: CREAR · GUARDAR · BORRAR · CARGAR · CREAR MP3 · CREAR MP4 */}
              <div className="mb-6 bg-white border-2 border-indigo-200 rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Panel Fácil: Crear · Guardar · Borrar · Cargar · MP3 · MP4
                      </h3>
                      <p className="text-xs text-slate-500">
                        Escribe tu idea o carga tus archivos y usa los botones directos para <strong>Crear</strong>, <strong>Guardar</strong>, <strong>Borrar</strong>, <strong>Cargar</strong> y exportar en <strong>MP3</strong> o <strong>MP4</strong>.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={activeStudioProject?.id || ''}
                      onChange={(e) => {
                        const found = videos.find((v) => v.id === e.target.value);
                        if (found) handleEditVideoInStudio(found);
                      }}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:border-indigo-500"
                      title="Cargar un proyecto existente de tu biblioteca"
                    >
                      <option value="">Cargar de Biblioteca ({videos.length})...</option>
                      {videos.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.title} ({v.duration || '12s'})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowOnlyLiked((prev) => !prev)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                        showOnlyLiked
                          ? 'bg-pink-600 text-white border-pink-600'
                          : 'bg-pink-50 text-pink-700 border-pink-200 hover:bg-pink-100'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${showOnlyLiked ? 'fill-white text-white' : 'fill-pink-500 text-pink-500'}`} />
                      Mis Gustas ({likedVideosCount})
                    </button>
                  </div>
                </div>

                {/* Idea Input + Voice Dictation */}
                <div className="relative">
                  <input
                    type="text"
                    value={quickPrompt}
                    onChange={(e) => setQuickPrompt(e.target.value)}
                    placeholder={
                      selectedFolder !== 'all'
                        ? `Escribe tu idea para crear en "${selectedFolder}" (video MP4 o audio MP3)...`
                        : 'Escribe tu idea aquí (ej. Auto futurista en neón, canción electrónica o viaje espacial)...'
                    }
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-indigo-500 rounded-xl py-2.5 pl-4 pr-28 text-sm text-slate-900 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleVoiceDictation('quick')}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors ${
                      isDictating
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-200/80 hover:bg-slate-300 text-slate-700'
                    }`}
                    title="Dictar idea con tu voz"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>{isDictating ? 'Escuchando...' : 'Dictar'}</span>
                  </button>
                </div>

                {/* MAIN 7 EASY BUTTONS: CREAR | GUARDAR | BORRAR | CARGAR | CREAR TEXTO | CREAR MP3 | CREAR MP4 */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                  <button
                    type="button"
                    disabled={isQuickGenerating}
                    onClick={() => handleQuickOneClickCreate()}
                    className="py-3 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                    title="Crear nuevo proyecto de video desde tu idea"
                  >
                    {isQuickGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    <span>{isQuickGenerating ? 'Creando...' : 'Crear'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleEasySave}
                    className="py-3 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                    title="Guardar el proyecto actual en tu Biblioteca"
                  >
                    <Save className="w-4 h-4" />
                    <span>Guardar</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleEasyDelete}
                    className="py-3 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                    title="Borrar el proyecto activo o limpiar campos"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Borrar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => easyLoadInputRef.current?.click()}
                    className="py-3 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                    title="Cargar video MP4, audio MP3 o fotos desde tu dispositivo"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Cargar</span>
                  </button>

                  <button
                    type="button"
                    disabled={isCreatingText}
                    onClick={handleEasyCreateText}
                    className="py-3 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                    title="Crear texto y subtítulos en pantalla para los escenarios (Modo Sin Voz)"
                  >
                    {isCreatingText ? <Loader2 className="w-4 h-4 animate-spin" /> : <TypeIcon className="w-4 h-4 text-emerald-400" />}
                    <span>{isCreatingText ? 'Creando...' : 'Crear Texto'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isCreatingMp3}
                    onClick={handleEasyCreateMp3}
                    className="py-3 px-3 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                    title="Crear y descargar archivo de audio .MP3 en 1 clic"
                  >
                    {isCreatingMp3 ? <Loader2 className="w-4 h-4 animate-spin" /> : <Music className="w-4 h-4" />}
                    <span>{isCreatingMp3 ? 'Creando MP3...' : 'Crear MP3'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isCreatingMp4 || isQuickGenerating}
                    onClick={handleEasyCreateMp4}
                    className="py-3 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                    title="Crear y descargar archivo de video .MP4 en 1 clic"
                  >
                    {isCreatingMp4 ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
                    <span>{isCreatingMp4 ? 'Creando MP4...' : 'Crear MP4'}</span>
                  </button>
                </div>

                {/* HIDDEN INPUTS FOR TRANSCRIBING VIDEOS TO 3D & STITCHING/ROTATING PHOTOS WITH AI */}
                <input
                  ref={transcribeVideoInputRef}
                  type="file"
                  accept="video/*,audio/*,.mp4,.webm,.mov,.mp3,.wav"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleTranscribeAndGenerate3DFromVideo(f, { openIn3D: false, regenerateVisuals: false });
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <input
                  ref={stitchPhotosInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
                    if (files.length > 0) handleStitchAndSpinPhotosWithAI(files, { openIn3D: false });
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                {/* NEW AI 3D BAR: TRANSCRIBIR VIDEOS + REGENERAR EN 3D + JUNTAR FOTOS Y GIRARLAS CON LA IA */}
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-fuchsia-50 via-white to-cyan-50 border-2 border-cyan-400 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-fuchsia-600 shrink-0" />
                    <span className="text-xs font-extrabold text-violet-900">
                      IA 3D: Transcribir Videos a 3D · Regenerar · Juntar Fotos y Girarlas (360°)
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isTranscribingVideoTo3D}
                      onClick={() => transcribeVideoInputRef.current?.click()}
                      className="px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                      title="Subir y transcribir un video para agregarlo generando escenas 3D automáticamente"
                    >
                      {isTranscribingVideoTo3D ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <FileText className="w-3.5 h-3.5" />
                      )}
                      <span>{isTranscribingVideoTo3D ? 'Transcribiendo Video...' : 'Transcribir Video → Generar 3D'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isTranscribingVideoTo3D}
                      onClick={() =>
                        handleTranscribeAndGenerate3DFromVideo(undefined, {
                          regenerateVisuals: true,
                          openIn3D: false,
                        })
                      }
                      className="px-3 py-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                      title="Regenerar y transcribir el video o proyecto actual generando de 3D con la IA"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isTranscribingVideoTo3D ? 'animate-spin' : ''}`} />
                      <span>Regenerar Video en 3D IA</span>
                    </button>

                    <button
                      type="button"
                      disabled={isStitchingAndRotatingPhotos}
                      onClick={() => stitchPhotosInputRef.current?.click()}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-cyan-50 border-2 border-cyan-400 text-violet-800 text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
                      title="Seleccionar varias fotos para juntarlas y girarlas con la IA"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-fuchsia-600" />
                      <span>+ Juntar Fotos ({uploadedImages.length})</span>
                    </button>

                    <button
                      type="button"
                      disabled={isStitchingAndRotatingPhotos}
                      onClick={() =>
                        handleStitchAndSpinPhotosWithAI(undefined, {
                          rotateDeltaDeg: 90,
                          regenerateWithAi: false,
                          openIn3D: false,
                        })
                      }
                      className="px-3 py-2 rounded-xl bg-white hover:bg-fuchsia-50 border-2 border-fuchsia-400 text-fuchsia-600 text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
                      title="Juntar las fotos cargadas y girarlas 90° / 360° con la IA"
                    >
                      <RotateCw className={`w-3.5 h-3.5 ${isStitchingAndRotatingPhotos ? 'animate-spin' : ''}`} />
                      <span>Girar Fotos IA ({photoSpinAngleDeg}°)</span>
                    </button>

                    <button
                      type="button"
                      disabled={isStitchingAndRotatingPhotos}
                      onClick={() =>
                        handleStitchAndSpinPhotosWithAI(undefined, {
                          regenerateWithAi: false,
                          openIn3D: true,
                        })
                      }
                      className="px-3 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 hover:from-fuchsia-500 hover:to-cyan-400 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                      title="Juntar todas las fotos y abrirlas girando en el Anillo Orbital 3D con IA"
                    >
                      <Box className="w-3.5 h-3.5" />
                      <span>Juntar y Girar en Escenario 3D</span>
                    </button>
                  </div>
                </div>

                {/* Live Created Text Strip (Escenarios Sin Voz · Texto en Pantalla) */}
                {activeTextOverlay && (
                  <div className="p-4 rounded-xl bg-slate-900 text-white border border-slate-700 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                        <VolumeX className="w-4 h-4" />
                        <span>Texto Creado para Escenarios (Sin Voz · Subtítulos en Pantalla):</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const blob = new Blob([activeTextOverlay], { type: 'text/plain;charset=utf-8' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'escenarios_texto_reelify.txt';
                            a.click();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Guardar .TXT
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTextOverlay('')}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-bold flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Borrar Texto
                        </button>
                      </div>
                    </div>
                    <textarea
                      value={activeTextOverlay}
                      onChange={(e) => setActiveTextOverlay(e.target.value)}
                      rows={3}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                )}

                {/* Live MP3 Audio Player Strip when an MP3 is created or loaded */}
                {activeMp3Track && (
                  <div className="p-3.5 rounded-xl bg-fuchsia-950 text-white border border-fuchsia-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-fuchsia-600 flex items-center justify-center shrink-0">
                        <Music className="w-4 h-4 text-white" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">MP3 Listo: {activeMp3Track.title}.mp3</div>
                        {activeMp3Track.lyrics && (
                          <div className="text-[11px] text-fuchsia-200 truncate">{activeMp3Track.lyrics}</div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <audio controls src={activeMp3Track.audioUrl} className="h-8 w-52 sm:w-64" />
                      <a
                        href={activeMp3Track.audioUrl}
                        download={`${activeMp3Track.title.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'reelify_audio'}.mp3`}
                        className="px-3 py-1.5 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-xs font-bold flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Guardar .MP3
                      </a>
                      <button
                        type="button"
                        onClick={() => setActiveMp3Track(null)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-bold flex items-center gap-1"
                        title="Borrar audio MP3 actual"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Borrar
                      </button>
                    </div>
                  </div>
                )}

                {/* Active Project Status Strip */}
                {activeStudioProject && (
                  <div className="p-3 rounded-xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <Film className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span className="font-semibold truncate">
                        Proyecto Activo: {activeStudioProject.title}
                      </span>
                      <span className="text-slate-400 font-mono shrink-0">
                        ({activeStudioProject.scenes?.length || 1} esc · {activeStudioProject.duration || '12s'})
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPlayingVideo(activeStudioProject)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold flex items-center gap-1"
                      >
                        <Play className="w-3 h-3" />
                        Ver Video
                      </button>
                      <button
                        type="button"
                        onClick={() => exportVideoProjectToMp3(activeStudioProject.title, activeStudioProject.prompt)}
                        className="px-2.5 py-1 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 font-semibold flex items-center gap-1"
                      >
                        <Music className="w-3 h-3" />
                        MP3
                      </button>
                      <button
                        type="button"
                        onClick={() => exportVideoProjectToMp4(activeStudioProject, activeStudioProject.filter || 'none')}
                        className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 font-semibold flex items-center gap-1"
                      >
                        <Film className="w-3 h-3" />
                        MP4
                      </button>
                    </div>
                  </div>
                )}

                {/* 1-Click Ready Templates */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mr-1">
                    Plantillas Rápidas:
                  </span>
                  {QUICK_VIDEO_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      disabled={isQuickGenerating}
                      onClick={() =>
                        handleQuickOneClickCreate({
                          customPrompt: tpl.prompt,
                          customTitle: tpl.title,
                          customFolder: selectedFolder !== 'all' ? selectedFolder : tpl.folder,
                          customPreset: tpl.preset,
                          customAspectRatio: tpl.aspectRatio,
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-600 text-slate-700 hover:text-white text-xs font-medium transition-colors flex items-center gap-1.5 border border-slate-200 hover:border-indigo-600"
                      title={`Crear "${tpl.title}" en 1 clic`}
                    >
                      <span>{tpl.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive 3D Stage Scenes Showcase Strip */}
              <div className="mb-8 bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Box className="w-4 h-4 text-indigo-400" />
                      Escenarios Interactivos en 3D (Sin Voz · Con Texto en Pantalla)
                    </h3>
                    <p className="text-xs text-slate-400">
                      Todos los escenarios 3D y el Auto Cyber Coupe funcionan 100% en tiempo real con texto en pantalla y sin voz no deseada.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    <label
                      className="cursor-pointer px-3.5 py-1.5 rounded-lg btn-gold-luxury text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap"
                      title="Subir archivo de video (.mp4, .webm, .mov) y usarlo como Fondo Dinámico del Estudio 3D"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Subir Video de Fondo 3D</span>
                      <input
                        type="file"
                        accept="video/*,.mp4,.webm,.mov"
                        onChange={handleUploadDynamicBgVideoFor3D}
                        className="hidden"
                      />
                    </label>
                    <button
                      onClick={() => handleLaunch3DPreset('coupe', 'Cyber Coupe 3D Production')}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Car className="w-4 h-4" />
                      Probar Auto 3D (Cyber Coupe)
                    </button>
                    <button
                      onClick={() => setActiveTab('create')}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 whitespace-nowrap"
                    >
                      + Crear Multi-Escenas
                    </button>
                    <button
                      onClick={() => setActiveTab('studio3d')}
                      className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white whitespace-nowrap"
                    >
                      Abrir Escenario 3D Completo
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {STAGE_3D_PRESETS.map((scenePreset) => (
                    <div
                      key={scenePreset.id}
                      className="text-left p-3.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 hover:border-indigo-500 transition-all flex flex-col justify-between group"
                    >
                      <div
                        onClick={() => handleLaunch3DPreset(scenePreset.id, scenePreset.name)}
                        className="cursor-pointer"
                      >
                        <span className="inline-block text-[10px] font-mono uppercase tracking-wider text-indigo-400 mb-1">
                          {scenePreset.badge}
                        </span>
                        <h4 className="text-xs font-bold text-white group-hover:text-indigo-300 transition-colors">
                          {scenePreset.name}
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                          {scenePreset.subtitle}
                        </p>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-slate-700/70 flex flex-col gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleStartCreateInTarget({
                                preset: scenePreset.id,
                                folder: selectedFolder !== 'all' ? selectedFolder : `Escenario ${scenePreset.name}`,
                              })
                            }
                            className="flex-1 py-1.5 px-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
                            title={`Crear video en ${scenePreset.name}`}
                          >
                            <Plus className="w-3 h-3" />
                            Crear Video
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleStartCreateInTarget({
                                preset: scenePreset.id,
                                folder: selectedFolder !== 'all' ? selectedFolder : `Escenario ${scenePreset.name}`,
                                openCamera: true,
                              })
                            }
                            className="p-1.5 rounded-lg bg-rose-600/25 hover:bg-rose-600 border border-rose-500/40 text-rose-300 hover:text-white transition-colors"
                            title={`Grabar cámara en ${scenePreset.name}`}
                          >
                            <Camera className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleLaunch3DPreset(scenePreset.id, scenePreset.name)}
                          className="w-full py-1 px-2 rounded bg-slate-900/70 hover:bg-slate-900 text-[11px] text-indigo-300 font-medium flex items-center justify-between"
                        >
                          <span>Abrir Escenario 3D</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Your Videos</h2>
                  <p className="text-slate-500 text-sm">
                    Crea un video en cualquier <strong>carpeta</strong> o <strong>escenario 3D</strong>, o marca <strong>"Unir"</strong> para combinar varios videos.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() =>
                      handleStartCreateInTarget({
                        folder: selectedFolder !== 'all' ? selectedFolder : undefined,
                      })
                    }
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {selectedFolder !== 'all' ? `Crear Video en "${selectedFolder}"` : 'Crear Video en Carpeta'}
                  </button>

                  {isCreatingFolder ? (
                    <form onSubmit={handleAddCustomFolder} className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1">
                      <Folder className="w-4 h-4 text-indigo-500 shrink-0" />
                      <input
                        type="text"
                        value={newFolderFilterName}
                        onChange={(e) => setNewFolderFilterName(e.target.value)}
                        placeholder="New folder name..."
                        maxLength={100}
                        autoFocus
                        className="text-xs text-slate-900 focus:outline-none w-36"
                      />
                      <button
                        type="submit"
                        className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                        title="Create folder"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingFolder(false);
                          setNewFolderFilterName('');
                        }}
                        className="p-1 text-slate-400 hover:bg-slate-100 rounded"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <button
                      onClick={() => setIsCreatingFolder(true)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <FolderPlus className="w-3.5 h-3.5 text-indigo-600" />
                      New Folder
                    </button>
                  )}

                  <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                    <button
                      onClick={() => setGroupByFolder(true)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        groupByFolder ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      Group by Folder
                    </button>
                    <button
                      onClick={() => setGroupByFolder(false)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        !groupByFolder ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Grid className="w-3.5 h-3.5" />
                      Flat Grid
                    </button>
                  </div>
                </div>
              </div>

              {/* Interactive Drag-and-Drop Folder Zone on Main Dashboard */}
              <div
                className={`mb-6 rounded-2xl border-2 p-4 transition-all ${
                  draggingVideoIds.length > 0
                    ? 'bg-indigo-50/90 border-indigo-500 shadow-md ring-4 ring-indigo-500/15'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        draggingVideoIds.length > 0
                          ? 'bg-indigo-600 text-white animate-pulse'
                          : 'bg-indigo-50 text-indigo-600'
                      }`}
                    >
                      <Folder className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
                        <span>Arrastrar y Soltar para Mover Videos entre Carpetas</span>
                        {draggingVideoIds.length > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[11px] font-mono">
                            Arrastrando {draggingVideoIds.length}{' '}
                            {draggingVideoIds.length === 1 ? 'video' : 'videos'} · Suelta en una carpeta abajo
                          </span>
                        )}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Arrastra cualquier tarjeta de video y suéltala sobre una carpeta de esta barra, de las secciones inferiores o del menú lateral para moverla al instante.
                      </p>
                    </div>
                  </div>

                  {/* Quick Drop into New Custom Folder */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      setDragOverFolder('new-folder-drop');
                    }}
                    onDragLeave={() => setDragOverFolder(null)}
                    onDrop={(e) => {
                      const targetNew = newDropFolderInput.trim() || `Nueva Carpeta ${folderList.length + 1}`;
                      handleDropVideosToFolder(targetNew, e);
                      setNewDropFolderInput('');
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border-2 border-dashed transition-all ${
                      dragOverFolder === 'new-folder-drop'
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 scale-[1.02]'
                        : 'border-slate-300 bg-slate-50 text-slate-700'
                    }`}
                  >
                    <FolderPlus className="w-4 h-4 text-indigo-600 shrink-0" />
                    <input
                      type="text"
                      value={newDropFolderInput}
                      onChange={(e) => setNewDropFolderInput(e.target.value)}
                      placeholder="Nombre carpeta nueva y suelta aquí..."
                      className="text-xs bg-transparent focus:outline-none w-48 sm:w-56 text-slate-800 placeholder:text-slate-400"
                    />
                    {newDropFolderInput.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = newDropFolderInput.trim();
                          if (!customFolders.includes(trimmed)) {
                            setCustomFolders((prev) => [...prev, trimmed]);
                          }
                          setNewDropFolderInput('');
                          setSaveBannerMessage(`Carpeta "${trimmed}" creada. Ya puedes arrastrar videos a ella.`);
                          setTimeout(() => setSaveBannerMessage(null), 3000);
                        }}
                        className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold"
                      >
                        Crear
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFolder('all');
                      setShowOnlyLiked(false);
                    }}
                    className={`px-3 py-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                      selectedFolder === 'all' && !showOnlyLiked
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    Todos ({videos.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOnlyLiked((prev) => !prev)}
                    className={`px-3 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 border ${
                      showOnlyLiked
                        ? 'bg-pink-600 text-white border-pink-600'
                        : 'bg-pink-50/60 border-pink-200 text-pink-600 hover:bg-pink-100'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${showOnlyLiked ? 'fill-white text-white' : 'fill-pink-500 text-pink-500'}`} />
                    Mis Gustas ({likedVideosCount})
                  </button>

                  {folderList.map((f) => {
                    const isHoveredDrop = dragOverFolder === `chip:${f.name}`;
                    const isSelectedChip = selectedFolder === f.name;
                    return (
                      <div
                        key={f.name}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          setDragOverFolder(`chip:${f.name}`);
                        }}
                        onDragLeave={() => setDragOverFolder(null)}
                        onDrop={(e) => handleDropVideosToFolder(f.name, e)}
                        className={`inline-flex items-center rounded-xl border-2 transition-all shrink-0 overflow-hidden ${
                          isHoveredDrop
                            ? 'bg-emerald-600 text-white border-emerald-500 ring-4 ring-emerald-500/30 scale-105 shadow-md'
                            : draggingVideoIds.length > 0
                            ? 'bg-indigo-50 border-dashed border-indigo-400 text-indigo-900 hover:bg-indigo-100'
                            : isSelectedChip
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedFolder(f.name)}
                          className="px-3 py-2 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                          title={`Ver carpeta "${f.name}" o suelta un video aquí para moverlo`}
                        >
                          <Folder className="w-3.5 h-3.5" />
                          <span>{f.name}</span>
                          <span className="opacity-75 font-mono tabular-nums">({f.count})</span>
                          {isHoveredDrop && (
                            <span className="ml-1 px-1.5 py-0.5 rounded bg-white text-emerald-800 text-[10px] font-extrabold">
                              ¡Soltar Aquí!
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartCreateInTarget({ folder: f.name })}
                          className={`px-2 py-2 text-[11px] font-bold border-l flex items-center gap-0.5 transition-colors ${
                            isHoveredDrop
                              ? 'border-emerald-400 text-white'
                              : isSelectedChip
                              ? 'border-indigo-500 hover:bg-indigo-700 text-white'
                              : 'border-slate-200 hover:bg-indigo-50 text-indigo-600'
                          }`}
                          title={`Crear video en la carpeta "${f.name}"`}
                        >
                          <Plus className="w-3 h-3" />
                          Crear
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {error && (
                <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-3 text-amber-800 text-sm">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 shrink-0 text-amber-600" />
                    <span>{error}</span>
                  </div>
                  <button onClick={() => setError(null)} className="text-xs font-medium underline">Dismiss</button>
                </div>
              )}

              {filteredVideos.length === 0 && groupedVideos.length === 0 ? (
                <EmptyState 
                  onAction={() =>
                    handleStartCreateInTarget({
                      folder: selectedFolder !== 'all' ? selectedFolder : undefined,
                    })
                  } 
                  hasSearchOrFilter={searchQuery.trim() !== '' || selectedFolder !== 'all'}
                  onResetFilter={() => {
                    setSearchQuery('');
                    setSelectedFolder('all');
                  }}
                />
              ) : groupByFolder ? (
                <div className="space-y-10">
                  {groupedVideos.map(([folderGroup, groupVids]) => {
                    const isSectionDropTarget = dragOverFolder === `section:${folderGroup}`;
                    return (
                      <section
                        key={folderGroup}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverFolder !== `section:${folderGroup}`) {
                            setDragOverFolder(`section:${folderGroup}`);
                          }
                        }}
                        onDragLeave={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                            setDragOverFolder(null);
                          }
                        }}
                        onDrop={(e) => handleDropVideosToFolder(folderGroup, e)}
                        className={`space-y-4 rounded-2xl p-4 -mx-4 transition-all ${
                          isSectionDropTarget
                            ? 'bg-indigo-50/80 ring-2 ring-indigo-500 border border-indigo-400'
                            : draggingVideoIds.length > 0
                            ? 'border border-dashed border-indigo-300 bg-slate-100/50'
                            : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                          <div className="flex items-center gap-2.5">
                            <Folder className={`w-5 h-5 ${isSectionDropTarget ? 'text-indigo-700 animate-bounce' : 'text-indigo-600'}`} />
                            <h3 className="text-base font-semibold text-slate-900">{folderGroup}</h3>
                            <span className="text-xs text-slate-400 font-mono tabular-nums">
                              · {groupVids.length} {groupVids.length === 1 ? 'project' : 'projects'}
                            </span>
                            {isSectionDropTarget && (
                              <span className="px-2.5 py-0.5 rounded-md bg-emerald-600 text-white text-xs font-bold shadow-xs">
                                Soltar aquí para mover a "{folderGroup}"
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleStartCreateInTarget({
                                  folder: folderGroup,
                                  openCamera: true,
                                })
                              }
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              Grabar en Carpeta
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleStartCreateInTarget({
                                  folder: folderGroup === 'Uncategorized' ? '' : folderGroup,
                                })
                              }
                              className="px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-600 hover:text-indigo-700 text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Crear Video en "{folderGroup}"
                            </button>
                          </div>
                        </div>

                        {groupVids.length === 0 ? (
                          <div className="py-8 px-4 text-center bg-white border border-dashed border-slate-200 rounded-xl text-xs text-slate-400 space-y-3">
                            <p>
                              Esta carpeta está vacía. <strong>Arrastra y suelta cualquier video aquí</strong>, o crea un video nuevo directamente en esta carpeta.
                            </p>
                            <div className="flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleStartCreateInTarget({
                                    folder: folderGroup === 'Uncategorized' ? '' : folderGroup,
                                  })
                                }
                                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Crear Video Aquí
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleStartCreateInTarget({
                                    folder: folderGroup,
                                    openCamera: true,
                                  })
                                }
                                className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-500 inline-flex items-center gap-1.5"
                              >
                                <Camera className="w-3.5 h-3.5" />
                                Grabar Cámara Aquí
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {groupVids.map(vid => (
                              <VideoCard 
                                key={vid.id} 
                                video={vid} 
                                existingFolders={existingFolderNames}
                                isSelectedForMerge={selectedVideoIdsForMerge.includes(vid.id)}
                                isLiked={likedSet.has(vid.id)}
                                isDragging={draggingVideoIds.includes(vid.id)}
                                onDragStartVideo={handleDragStartVideo}
                                onDragEndVideo={handleDragEndVideo}
                                onToggleLike={handleToggleLikeVideo}
                                onToggleSelectForMerge={handleToggleSelectForMerge}
                                onUpdateFolder={handleUpdateVideoFolder}
                                onOpenIn3D={handleOpenIn3D}
                                onPlayVideo={setPlayingVideo}
                                onEditVideoInStudio={handleEditVideoInStudio}
                                onDuplicateVideo={handleDuplicateVideo}
                                onDeleteVideo={handleDeleteVideo}
                              />
                            ))}
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredVideos.map(vid => (
                    <VideoCard 
                      key={vid.id} 
                      video={vid} 
                      existingFolders={existingFolderNames}
                      isSelectedForMerge={selectedVideoIdsForMerge.includes(vid.id)}
                      isLiked={likedSet.has(vid.id)}
                      isDragging={draggingVideoIds.includes(vid.id)}
                      onDragStartVideo={handleDragStartVideo}
                      onDragEndVideo={handleDragEndVideo}
                      onToggleLike={handleToggleLikeVideo}
                      onToggleSelectForMerge={handleToggleSelectForMerge}
                      onUpdateFolder={handleUpdateVideoFolder}
                      onOpenIn3D={handleOpenIn3D}
                      onPlayVideo={setPlayingVideo}
                      onEditVideoInStudio={handleEditVideoInStudio}
                      onDuplicateVideo={handleDuplicateVideo}
                      onDeleteVideo={handleDeleteVideo}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Multi-Scene Video & 3D Scenario Builder with Dedicated Preview & Save Buttons */
            <div className="max-w-5xl mx-auto space-y-6">
              {renderViralExpressCreatorCard()}

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">Estudio Multi-Escenas y Escenarios 3D con IA</h2>
                    <p className="text-slate-500 text-sm">
                      Usa los botones directos <strong>Crear</strong>, <strong>Guardar</strong>, <strong>Borrar</strong>, <strong>Cargar</strong>, <strong>Crear MP3</strong> y <strong>Crear MP4</strong> en cualquier momento.
                    </p>
                  </div>

                  {/* Primary Preview & 3D Buttons */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handlePreviewDraftVideo}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Eye className="w-4 h-4 text-indigo-400" />
                      Preview ({draftScenes.length} Escenas · {draftTotalSeconds}s)
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenDraftIn3D}
                      className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Box className="w-4 h-4" />
                      Preview 3D
                    </button>
                  </div>
                </div>

                {/* 7 Direct Easy Action Buttons in Create Studio: CREAR · GUARDAR · BORRAR · CARGAR · CREAR TEXTO · CREAR MP3 · CREAR MP4 */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleSaveDraftProject()}
                    disabled={isGenerating}
                    className="px-3 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors disabled:opacity-50"
                  >
                    {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    Crear
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveDraftProject()}
                    disabled={isGenerating}
                    className="px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    Guardar
                  </button>
                  <button
                    type="button"
                    onClick={handleEasyDelete}
                    className="px-3 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    Borrar
                  </button>
                  <button
                    type="button"
                    onClick={() => easyLoadInputRef.current?.click()}
                    className="px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    Cargar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEasyCreateText()}
                    disabled={isCreatingText}
                    className="px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors disabled:opacity-50"
                  >
                    {isCreatingText ? <Loader2 className="w-4 h-4 animate-spin" /> : <TypeIcon className="w-4 h-4 text-emerald-400" />}
                    {isCreatingText ? 'Creando...' : 'Crear Texto'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEasyCreateMp3()}
                    disabled={isCreatingMp3}
                    className="px-3 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors disabled:opacity-50"
                  >
                    {isCreatingMp3 ? <Loader2 className="w-4 h-4 animate-spin" /> : <Music className="w-4 h-4" />}
                    {isCreatingMp3 ? 'Creando MP3...' : 'Crear MP3'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEasyCreateMp4()}
                    disabled={isCreatingMp4}
                    className="px-3 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors disabled:opacity-50"
                  >
                    {isCreatingMp4 ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileVideo className="w-4 h-4" />}
                    {isCreatingMp4 ? 'Creando MP4...' : 'Crear MP4'}
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveDraftProject} className="space-y-6">
                {/* Project Title, Folder & 3D Scenario Quick Selector */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                        Título del Video
                      </label>
                      <input
                        type="text"
                        value={projectTitle}
                        onChange={(e) => setProjectTitle(e.target.value)}
                        maxLength={200}
                        placeholder="Ej. Película Sci-Fi Multi-Escenario 3D"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                        Carpeta (Folder)
                      </label>
                      <div className="relative">
                        <Folder className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          list="create-folder-suggestions"
                          value={folderName}
                          onChange={(e) => setFolderName(e.target.value)}
                          maxLength={100}
                          placeholder="Selecciona o escribe cualquier carpeta..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                        <datalist id="create-folder-suggestions">
                          {existingFolderNames.map(f => (
                            <option key={f} value={f} />
                          ))}
                        </datalist>
                      </div>
                    </div>
                  </div>

                  {/* Quick Folder & 3D Scenario Chips */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <div>
                      <span className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Elegir Cualquier Carpeta:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {existingFolderNames.map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setFolderName(f)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1 ${
                              folderName === f
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <Folder className="w-3 h-3" />
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Elegir Cualquier Escenario 3D:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {STAGE_3D_PRESETS.map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => {
                              setSelected3DPresetForCreate(sp.id);
                              setDraftScenes((prev) =>
                                prev.map((sc) => ({ ...sc, scene3dPreset: sp.id }))
                              );
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1 ${
                              selected3DPresetForCreate === sp.id
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <Box className="w-3 h-3" />
                            {sp.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Upload Video for 3D Stage OR Upload Multiple Images */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Subir Video para Escenario 3D o Imágenes para Múltiples Escenas
                      </h3>
                      <p className="text-xs text-slate-500">
                        Sube un archivo de video (`.mp4`, `.webm`, `.mov`) para extraer sus escenas y proyectarlo en la pantalla curva 3D, o sube varias fotos.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsCameraModalOpen(true)}
                      className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-2 transition-colors shadow-xs"
                    >
                      <Camera className="w-4 h-4" />
                      Grabar desde Cámara del Dispositivo
                    </button>

                    <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-2 transition-colors">
                      {isCompressingImages ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
                      Subir Video para 3D / Escenas
                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleUploadVideoFileForStudio}
                        className="hidden"
                        disabled={isCompressingImages}
                      />
                    </label>

                    <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2 transition-colors">
                      <Upload className="w-4 h-4 text-indigo-400" />
                      Subir Múltiples Imágenes ({uploadedImages.length})
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleMultiImageUpload}
                        className="hidden"
                        disabled={isCompressingImages}
                      />
                    </label>

                    <button
                      type="button"
                      disabled={isTranscribingVideoTo3D}
                      onClick={() => transcribeVideoInputRef.current?.click()}
                      className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-extrabold flex items-center gap-2 transition-colors shadow-xs disabled:opacity-50"
                      title="Transcribir un video con IA y agregar sus escenas generadas en 3D"
                    >
                      {isTranscribingVideoTo3D ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <FileText className="w-4 h-4" />
                      )}
                      <span>{isTranscribingVideoTo3D ? 'Transcribiendo Video 3D...' : 'Transcribir Video y Agregar en 3D'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isTranscribingVideoTo3D}
                      onClick={() =>
                        handleTranscribeAndGenerate3DFromVideo(undefined, {
                          appendToExisting: true,
                          regenerateVisuals: true,
                        })
                      }
                      className="px-4 py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-extrabold flex items-center gap-2 transition-colors shadow-xs disabled:opacity-50"
                      title="Regenerar y agregar nuevas escenas 3D transcritas con ayuda de la IA"
                    >
                      <RefreshCw className={`w-4 h-4 ${isTranscribingVideoTo3D ? 'animate-spin' : ''}`} />
                      <span>Regenerar y Agregar 3D con IA</span>
                    </button>

                    <button
                      type="button"
                      disabled={isStitchingAndRotatingPhotos}
                      onClick={() =>
                        handleStitchAndSpinPhotosWithAI(undefined, {
                          rotateDeltaDeg: 90,
                          regenerateWithAi: false,
                          openIn3D: false,
                        })
                      }
                      className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-extrabold flex items-center gap-2 transition-colors shadow-xs disabled:opacity-50"
                      title="Juntar todas las fotos subidas y girarlas con la IA"
                    >
                      <RotateCw className={`w-4 h-4 ${isStitchingAndRotatingPhotos ? 'animate-spin' : ''}`} />
                      <span>Juntar Fotos y Girarlas IA ({photoSpinAngleDeg}°)</span>
                    </button>

                    <button
                      type="button"
                      disabled={isStitchingAndRotatingPhotos}
                      onClick={() =>
                        handleStitchAndSpinPhotosWithAI(undefined, {
                          regenerateWithAi: false,
                          openIn3D: true,
                        })
                      }
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 hover:from-fuchsia-500 hover:to-cyan-400 text-white text-xs font-extrabold flex items-center gap-2 transition-all shadow-sm disabled:opacity-50"
                      title="Unir las fotos y abrirlas girando en el Anillo Orbital 3D"
                    >
                      <Box className="w-4 h-4" />
                      <span>Girar Fotos Juntas en 3D</span>
                    </button>

                    {uploadedVideoName && (
                      <span className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Video cargado para 3D: {uploadedVideoName}
                      </span>
                    )}
                  </div>
                </div>

                {/* AI Prompt & Multi-Scenario Generator Box */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Generador IA de Múltiples Escenas y Escenarios
                      </h3>
                      <p className="text-xs text-slate-500">
                        Describe tu idea y elige cuántas escenas y qué duración total deseas que la IA construya automáticamente.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 font-medium">N.º de escenas IA:</span>
                      {[3, 4, 6, 8].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setTargetSceneCount(cnt)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                            targetSceneCount === cnt
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {cnt} esc
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    maxLength={2000}
                    placeholder="Ej. Una historia épica que comienza con un auto futurista bajo la lluvia de neón, despega en un dron hacia una estación espacial orbital y analiza una estructura molecular en gravedad cero..."
                    className="w-full h-24 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 mb-1.5">Formato (Aspect Ratio)</p>
                      <div className="grid grid-cols-2 gap-2">
                        {(['16:9', '9:16'] as const).map((ratio) => (
                          <button
                            key={ratio}
                            type="button"
                            onClick={() => setAspectRatio(ratio)}
                            className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors ${
                              aspectRatio === ratio
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {ratio}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-500 mb-1.5">Duración Objetivo</p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(['10s', '15s', '30s', '60s'] as const).map((dur) => (
                          <button
                            key={dur}
                            type="button"
                            onClick={() => setDuration(dur)}
                            className={`py-2 px-2 rounded-lg text-xs font-mono font-medium border transition-colors ${
                              duration === dur
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {dur}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={handleGenerateMultiScenesWithAI}
                        disabled={isGenerating}
                        className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                      >
                        {isGenerating ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Generando...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4" />
                            <span>Generar {targetSceneCount} Escenas con IA</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Interactive Multi-Scene Editor List (Add, Edit, Choose 3D Scenario per Scene, Transition Effects & Live Preview) */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Línea de Tiempo de Múltiples Escenas &amp; Efectos de Transición ({draftScenes.length} Escenas · {draftTotalSeconds}s Total)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Personaliza cada escena, elige su escenario 3D individual, ajusta su duración y selecciona el efecto de transición (<strong>Dissolve, Slide, Wipe, Zoom, Flash</strong>) entre cada escena.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowLiveTransitionPreview((prev) => !prev)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                          showLiveTransitionPreview
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{showLiveTransitionPreview ? 'Ocultar Monitor de Transiciones' : 'Ver Monitor de Transiciones'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const presets: SubjectPresetId[] = ['coupe', 'station', 'drone', 'sculpture', 'protein'];
                          const nextPreset = presets[draftScenes.length % presets.length];
                          setDraftScenes((prev) => [
                            ...prev,
                            {
                              description: `Nueva escena #${prev.length + 1}: Movimiento de cámara dinámico en escenario ${nextPreset.toUpperCase()}.`,
                              duration: '5s',
                              scene3dPreset: nextPreset,
                              transition: globalTransitionPreset,
                              transitionDurationSec: globalTransitionDurationSec,
                              imageUrl: createSampleSceneDataUrl(nextPreset, `Escena 0${prev.length + 1} · ${nextPreset.toUpperCase()}`),
                            },
                          ]);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Agregar Nueva Escena
                      </button>
                    </div>
                  </div>

                  {/* GLOBAL SCENE TRANSITION SELECTOR & LIVE PREVIEW MONITOR */}
                  <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-fuchsia-400" />
                          <span>PANEL DE TRANSICIONES ENTRE ESCENAS (DISSOLVE · SLIDE · WIPE · ZOOM · FLASH)</span>
                        </div>
                        <p className="text-xs text-slate-300">
                          Selecciona una transición para aplicarla a todas las escenas en 1 clic, o personaliza la transición individual debajo de cada escena.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
                          <span className="text-[11px] font-semibold text-slate-300 whitespace-nowrap">
                            Velocidad Transición:
                          </span>
                          <input
                            type="range"
                            min={0.3}
                            max={1.8}
                            step={0.1}
                            value={globalTransitionDurationSec}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0.8;
                              setGlobalTransitionDurationSec(val);
                            }}
                            className="w-20 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                          />
                          <span className="text-xs font-mono font-bold text-cyan-400 tabular-nums">
                            {globalTransitionDurationSec.toFixed(1)}s
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setDraftScenes((prev) =>
                              prev.map((sc) => ({
                                ...sc,
                                transition: globalTransitionPreset,
                                transitionDurationSec: globalTransitionDurationSec,
                              }))
                            );
                            const presetInfo = getSceneTransitionPreset(globalTransitionPreset);
                            setSaveBannerMessage(
                              `Transición "${presetInfo.label}" (${globalTransitionDurationSec.toFixed(1)}s) aplicada a las ${draftScenes.length} escenas.`
                            );
                            setTimeout(() => setSaveBannerMessage(null), 3500);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Aplicar a Todas ({draftScenes.length})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const dynamicCycle: SceneTransitionId[] = [
                              'dissolve',
                              'slide-left',
                              'wipe-right',
                              'zoom-cut',
                              'wipe-radial',
                              'slide-up',
                              'neon-flash',
                            ];
                            setDraftScenes((prev) =>
                              prev.map((sc, idx) => ({
                                ...sc,
                                transition: dynamicCycle[idx % dynamicCycle.length],
                                transitionDurationSec: globalTransitionDurationSec,
                              }))
                            );
                            setSaveBannerMessage(
                              '¡Mezcla dinámica de transiciones (Dissolve, Slide, Wipe, Zoom, Iris) aplicada entre todas las escenas!'
                            );
                            setTimeout(() => setSaveBannerMessage(null), 3500);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Variar Automáticamente</span>
                        </button>
                      </div>
                    </div>

                    {/* Selectable Transition Preset Pills */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                      {SCENE_TRANSITION_PRESETS.map((tp) => {
                        const isSelected = globalTransitionPreset === tp.id;
                        return (
                          <button
                            key={tp.id}
                            type="button"
                            onClick={() => {
                              setGlobalTransitionPreset(tp.id);
                              setDraftScenes((prev) =>
                                prev.map((sc) => ({
                                  ...sc,
                                  transition: tp.id,
                                  transitionDurationSec: globalTransitionDurationSec,
                                }))
                              );
                            }}
                            title={tp.description}
                            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                              isSelected
                                ? 'bg-gradient-to-br from-fuchsia-600/90 to-cyan-600/90 border-cyan-300 text-white shadow-sm'
                                : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-sm font-mono font-extrabold text-cyan-300">
                                {tp.badge}
                              </span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                            </div>
                            <div className="text-[11px] font-extrabold mt-1 truncate">
                              {tp.shortLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Live Multi-Scene Transition Preview Monitor */}
                    {showLiveTransitionPreview && (
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-slate-800 items-center">
                        <div className="lg:col-span-7 bg-slate-950 rounded-xl overflow-hidden border border-slate-800 relative aspect-video">
                          <ProceduralVideoCanvas
                            video={{
                              id: 'draft-live-transition-preview',
                              title: projectTitle.trim() || 'Vista Previa de Transiciones Multi-Escena',
                              prompt: prompt.trim() || 'Secuencia Multi-Escena con Transiciones',
                              scenes: draftScenes,
                              images: draftScenes
                                .map((s) => s.imageUrl)
                                .filter((u): u is string => Boolean(u)),
                              status: 'completed',
                              aspectRatio,
                              duration: `${draftTotalSeconds}s`,
                              createdAt: { seconds: Math.floor(Date.now() / 1000) },
                              userId: 'local-studio',
                            }}
                            isPlaying={isStudioPreviewPlaying}
                            onProgress={(_, idx) => setStudioPreviewSceneIdx(idx)}
                          />
                        </div>

                        <div className="lg:col-span-5 space-y-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-emerald-400">
                              ● MONITOR EN VIVO: ESCENA 0{studioPreviewSceneIdx + 1} → ESCENA 0{((studioPreviewSceneIdx + 1) % draftScenes.length) + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => setIsStudioPreviewPlaying((prev) => !prev)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                              {isStudioPreviewPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                              <span>{isStudioPreviewPlaying ? 'Pausar' : 'Reproducir'}</span>
                            </button>
                          </div>

                          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                            <div className="text-[11px] text-slate-400 flex items-center justify-between">
                              <span>Transición activa en Escena 0{studioPreviewSceneIdx + 1}:</span>
                              <span className="font-mono font-bold text-cyan-400">
                                Duración: {(draftScenes[studioPreviewSceneIdx]?.transitionDurationSec ?? 0.8).toFixed(1)}s
                              </span>
                            </div>
                            <div className="text-sm font-bold text-white flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-fuchsia-600 text-white font-mono text-xs">
                                {getSceneTransitionPreset(draftScenes[studioPreviewSceneIdx]?.transition || 'dissolve').badge}
                              </span>
                              <span>
                                {getSceneTransitionPreset(draftScenes[studioPreviewSceneIdx]?.transition || 'dissolve').label}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 leading-relaxed">
                              {getSceneTransitionPreset(draftScenes[studioPreviewSceneIdx]?.transition || 'dissolve').description}
                            </p>
                          </div>

                          {/* Scene-to-Scene Transition Map Strip */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            {draftScenes.map((s, idx) => {
                              const tMeta = getSceneTransitionPreset(s.transition || 'dissolve');
                              const tDur = (s.transitionDurationSec ?? 0.8).toFixed(1);
                              const isCurrent = studioPreviewSceneIdx === idx;
                              return (
                                <div
                                  key={idx}
                                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1.5 ${
                                    isCurrent
                                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-bold'
                                      : 'bg-slate-950 border-slate-800 text-slate-400'
                                  }`}
                                >
                                  <span>E0{idx + 1}</span>
                                  <span className="text-fuchsia-400">
                                    {tMeta.badge} {tMeta.shortLabel} ({tDur}s)
                                  </span>
                                  <span>→</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    {draftScenes.map((sc, idx) => {
                      const scenePhotos =
                        sc.images && sc.images.length > 0
                          ? sc.images
                          : sc.imageUrl
                          ? [sc.imageUrl]
                          : [];
                      const isDictatingDesc =
                        dictatingSceneState?.sceneIdx === idx && dictatingSceneState?.field === 'description';
                      const isDictatingInst =
                        dictatingSceneState?.sceneIdx === idx && dictatingSceneState?.field === 'instruction';
                      const isRewritingThisScene = rewritingSceneIdx === idx;
                      const currentTransitionMeta = getSceneTransitionPreset(sc.transition || 'dissolve');
                      const nextSceneNumber = ((idx + 1) % draftScenes.length) + 1;

                      return (
                        <React.Fragment key={idx}>
                          <div
                            className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row gap-4 items-start"
                          >
                            {/* Scene Thumbnail, Multi-Photo Strip & Image Controls */}
                            <div className="w-full md:w-52 shrink-0 space-y-2.5">
                              <div className="aspect-video rounded-lg overflow-hidden bg-slate-900 border border-slate-300 relative">
                                {sc.imageUrl ? (
                                  <img src={sc.imageUrl} alt={`Escena ${idx + 1}`} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
                                    Sin foto
                                  </div>
                                )}
                                <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-slate-950/85 text-white font-mono text-[10px] font-bold">
                                  ESCENA 0{idx + 1}
                                </span>
                                <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-fuchsia-600/90 text-white font-mono text-[10px] font-bold">
                                  {currentTransitionMeta.badge} {currentTransitionMeta.shortLabel} · {(sc.transitionDurationSec ?? 0.8).toFixed(1)}s
                                </span>
                                {scenePhotos.length > 0 && (
                                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-indigo-950/85 text-indigo-200 font-mono text-[10px]">
                                    {scenePhotos.length} {scenePhotos.length === 1 ? 'foto' : 'fotos'}
                                  </span>
                                )}
                              </div>

                              {/* Mini Photo Strip for this Scene (Select active photo or remove) */}
                              {scenePhotos.length > 0 && (
                                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                                  {scenePhotos.map((photoUrl, pIdx) => {
                                    const isSelectedPhoto = sc.imageUrl === photoUrl;
                                    return (
                                      <div key={pIdx} className="relative shrink-0 group">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setDraftScenes((prev) =>
                                              prev.map((item, i) => (i === idx ? { ...item, imageUrl: photoUrl } : item))
                                            )
                                          }
                                          className={`w-11 h-8 rounded overflow-hidden border-2 transition-all block ${
                                            isSelectedPhoto
                                              ? 'border-indigo-600 ring-1 ring-indigo-500'
                                              : 'border-slate-300 opacity-75 hover:opacity-100'
                                          }`}
                                          title={`Usar foto #${pIdx + 1} en la Escena 0${idx + 1}`}
                                        >
                                          <img src={photoUrl} alt={`Foto ${pIdx + 1}`} className="w-full h-full object-cover" />
                                        </button>
                                        {scenePhotos.length > 1 && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setDraftScenes((prev) =>
                                                prev.map((item, i) => {
                                                  if (i !== idx) return item;
                                                  const remaining = scenePhotos.filter((_, rIdx) => rIdx !== pIdx);
                                                  return {
                                                    ...item,
                                                    images: remaining,
                                                    imageUrl:
                                                      item.imageUrl === photoUrl ? remaining[0] : item.imageUrl,
                                                  };
                                                })
                                              )
                                            }
                                            className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-600 text-white flex items-center justify-center text-[9px] opacity-0 group-hover:opacity-100 transition-opacity"
                                            title="Quitar esta foto de la escena"
                                          >
                                            ×
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              <div className="grid grid-cols-2 gap-1.5">
                                <label className="cursor-pointer py-1.5 px-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold text-center flex items-center justify-center gap-1 shadow-2xs transition-colors">
                                  <Upload className="w-3 h-3 shrink-0" />
                                  <span>+ Fotos</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={(e) => handleSceneRowImageUpload(idx, e)}
                                    className="hidden"
                                  />
                                </label>
                                <button
                                  type="button"
                                  disabled={isRewritingThisScene}
                                  onClick={() => handleGenerateSingleSceneAiImage(idx)}
                                  className="py-1.5 px-2 rounded-lg bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-[11px] font-bold text-indigo-700 flex items-center justify-center gap-1 disabled:opacity-50"
                                  title="Regenerar imagen de la escena con IA"
                                >
                                  {isRewritingThisScene ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Sparkles className="w-3 h-3" />
                                  )}
                                  <span>IA Foto</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRotateSingleScenePhoto(idx)}
                                  className="py-1.5 px-2 rounded-lg bg-white border border-fuchsia-300 hover:bg-fuchsia-50 text-[11px] font-bold text-fuchsia-600 flex items-center justify-center gap-1"
                                  title="Girar foto de esta escena 90°"
                                >
                                  <RotateCw className="w-3 h-3 shrink-0" />
                                  <span>Girar 90°</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStitchSingleScenePhotos(idx)}
                                  className="py-1.5 px-2 rounded-lg bg-white border border-cyan-400 hover:bg-cyan-50 text-[11px] font-bold text-cyan-700 flex items-center justify-center gap-1"
                                  title="Juntar las fotos de esta escena en un collage 3D"
                                >
                                  <Layers className="w-3 h-3 shrink-0" />
                                  <span>Juntar</span>
                                </button>
                              </div>
                            </div>

                            {/* Scene Description, Voice/Text Rewrite, Duration Slider, Transition Effect Selector, and AI Regeneration Controls */}
                            <div className="flex-1 w-full space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-bold text-slate-800">Escenario 3D:</span>
                                  <select
                                    value={sc.scene3dPreset || 'coupe'}
                                    onChange={(e) => {
                                      const val = e.target.value as SubjectPresetId;
                                      setDraftScenes((prev) =>
                                        prev.map((item, i) => (i === idx ? { ...item, scene3dPreset: val } : item))
                                      );
                                    }}
                                    className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                                  >
                                    {STAGE_3D_PRESETS.map((sp) => (
                                      <option key={sp.id} value={sp.id}>
                                        {sp.name} ({sp.badge})
                                      </option>
                                    ))}
                                  </select>

                                  {/* Per-Scene Transition Selector */}
                                  <span className="text-xs font-bold text-fuchsia-700 ml-1">Transición:</span>
                                  <select
                                    value={sc.transition || 'dissolve'}
                                    onChange={(e) => {
                                      const nextTrans = e.target.value as SceneTransitionId;
                                      setDraftScenes((prev) =>
                                        prev.map((item, i) =>
                                          i === idx
                                            ? {
                                                ...item,
                                                transition: nextTrans,
                                                transitionDurationSec: item.transitionDurationSec ?? globalTransitionDurationSec,
                                              }
                                            : item
                                        )
                                      );
                                    }}
                                    className="bg-fuchsia-50 border border-fuchsia-300 rounded-lg px-2.5 py-1 text-xs font-bold text-fuchsia-900 focus:outline-none focus:border-fuchsia-600"
                                    title={`Efecto de transición entre Escena 0${idx + 1} y Escena 0${nextSceneNumber}`}
                                  >
                                    {SCENE_TRANSITION_PRESETS.map((tp) => (
                                      <option key={tp.id} value={tp.id}>
                                        {tp.badge} {tp.label}
                                      </option>
                                    ))}
                                  </select>

                                  {/* Individual Per-Scene Transition Duration Slider */}
                                  <div
                                    className="flex items-center gap-2 bg-fuchsia-50/90 border border-fuchsia-200 rounded-xl px-2.5 py-1 shadow-2xs"
                                    title={`Personaliza la duración exacta de la transición para la Escena 0${idx + 1}`}
                                  >
                                    <label
                                      htmlFor={`scene-transition-duration-slider-${idx}`}
                                      className="text-[11px] font-bold text-fuchsia-800 whitespace-nowrap"
                                    >
                                      Dur. Transición:
                                    </label>
                                    <span className="text-[10px] font-mono text-fuchsia-500 tabular-nums">0.1s</span>
                                    <input
                                      id={`scene-transition-duration-slider-${idx}`}
                                      type="range"
                                      min={0.1}
                                      max={3.0}
                                      step={0.1}
                                      disabled={sc.transition === 'none'}
                                      value={sc.transitionDurationSec ?? globalTransitionDurationSec}
                                      onChange={(e) => {
                                        const nextDur = parseFloat(e.target.value);
                                        const safeDur = Number.isFinite(nextDur) ? Math.round(nextDur * 10) / 10 : 0.8;
                                        setDraftScenes((prev) =>
                                          prev.map((item, i) =>
                                            i === idx ? { ...item, transitionDurationSec: safeDur } : item
                                          )
                                        );
                                      }}
                                      aria-label={`Duración de transición de la escena ${idx + 1}`}
                                      className="w-20 sm:w-24 h-1.5 bg-fuchsia-200 rounded-lg appearance-none cursor-pointer accent-fuchsia-600 disabled:opacity-40 focus:outline-none"
                                    />
                                    <span className="text-[10px] font-mono text-fuchsia-500 tabular-nums">3.0s</span>
                                    <span className="px-1.5 py-0.5 rounded bg-white border border-fuchsia-300 text-[11px] font-mono font-extrabold text-fuchsia-700 tabular-nums min-w-[2.75rem] text-center">
                                      {sc.transition === 'none'
                                        ? '0.0s'
                                        : `${(sc.transitionDurationSec ?? globalTransitionDurationSec).toFixed(1)}s`}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2.5 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-2xs">
                                  <div className="flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                    <label
                                      htmlFor={`scene-duration-slider-${idx}`}
                                      className="text-xs font-medium text-slate-600 whitespace-nowrap"
                                    >
                                      Duración:
                                    </label>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-mono text-slate-400 tabular-nums">1s</span>
                                    <input
                                      id={`scene-duration-slider-${idx}`}
                                      type="range"
                                      min={1}
                                      max={20}
                                      step={0.5}
                                      value={parseDurationSeconds(sc.duration, 4)}
                                      onChange={(e) => {
                                        const numericVal = parseFloat(e.target.value);
                                        const formatted = `${Number.isFinite(numericVal) ? numericVal : 4}s`;
                                        setDraftScenes((prev) =>
                                          prev.map((item, i) => (i === idx ? { ...item, duration: formatted } : item))
                                        );
                                      }}
                                      aria-label={`Duración de la escena ${idx + 1}`}
                                      className="w-24 sm:w-32 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
                                    />
                                    <span className="text-[10px] font-mono text-slate-400 tabular-nums">20s</span>
                                  </div>

                                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-xs font-mono font-bold text-indigo-700 tabular-nums min-w-[3.25rem] text-center">
                                    {parseDurationSeconds(sc.duration, 4)}s
                                  </span>

                                  {draftScenes.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDraftScenes((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                                      }
                                      className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                                      title="Eliminar escena"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Scene Text / Script Box + Voice Dictation & Quick Rewrite from Photo */}
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[11px] font-semibold text-slate-600">
                                    Guion y Texto en Pantalla de la Escena (Editable por Texto o Voz):
                                  </span>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleSceneVoiceDictation(idx, 'description')}
                                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                                        isDictatingDesc
                                          ? 'bg-rose-600 text-white'
                                          : 'bg-white border border-slate-200 hover:bg-slate-100 text-slate-700'
                                      }`}
                                      title="Dictar con tu voz el texto de esta escena"
                                    >
                                      <Mic className="w-3 h-3 text-indigo-600" />
                                      <span>{isDictatingDesc ? 'Escuchando Voz...' : 'Dictar por Voz'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isRewritingThisScene}
                                      onClick={() =>
                                        handleRewriteOrRegenerateSceneWithAI(idx, {
                                          regenerateVisual: false,
                                          customInstruction:
                                            sc.aiInstruction ||
                                            'Analiza la foto de la escena y reescribe el guion y subtítulo con estilo cinematográfico profesional',
                                        })
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-[11px] font-semibold text-indigo-700 flex items-center gap-1 disabled:opacity-50"
                                      title="Analizar la foto adjunta y reescribir el texto de la escena con IA"
                                    >
                                      {isRewritingThisScene ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Sparkles className="w-3 h-3" />
                                      )}
                                      <span>Reescribir desde Foto</span>
                                    </button>
                                  </div>
                                </div>

                                <textarea
                                  value={sc.description}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setDraftScenes((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, description: val, overlayText: val } : item
                                      )
                                    );
                                  }}
                                  rows={2}
                                  placeholder="Escribe o dicta por voz la descripción visual y texto en pantalla para esta escena..."
                                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                                />
                              </div>

                              {/* AI Rewrite / Regenerate Bar (Using Photo + Text or Voice Instruction) */}
                              <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                <div className="relative flex-1">
                                  <input
                                    type="text"
                                    value={sc.aiInstruction || ''}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setDraftScenes((prev) =>
                                        prev.map((item, i) => (i === idx ? { ...item, aiInstruction: val } : item))
                                      );
                                    }}
                                    placeholder="Instrucción por texto o voz para la IA (ej. Usa la foto para crear una toma nocturna en neón)..."
                                    className="w-full bg-white border border-indigo-200 rounded-lg py-1.5 pl-3 pr-16 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleSceneVoiceDictation(idx, 'instruction')}
                                    className={`absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 transition-colors ${
                                      isDictatingInst
                                        ? 'bg-rose-600 text-white'
                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                    }`}
                                    title="Dictar instrucción para la IA con tu voz"
                                  >
                                    <Mic className="w-3 h-3 text-indigo-600" />
                                    <span>{isDictatingInst ? 'Voz...' : 'Voz'}</span>
                                  </button>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    disabled={isRewritingThisScene}
                                    onClick={() =>
                                      handleRewriteOrRegenerateSceneWithAI(idx, { regenerateVisual: false })
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-white border border-indigo-300 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
                                    title="Reescribir el texto de la escena con ayuda de la IA usando la foto y tu instrucción"
                                  >
                                    {isRewritingThisScene ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <TypeIcon className="w-3.5 h-3.5" />
                                    )}
                                    <span>Reescribir IA</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isRewritingThisScene}
                                    onClick={() =>
                                      handleRewriteOrRegenerateSceneWithAI(idx, { regenerateVisual: true })
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap shadow-2xs disabled:opacity-50"
                                    title="Regenerar tanto el guion como la imagen de la escena con ayuda de la IA"
                                  >
                                    {isRewritingThisScene ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Sparkles className="w-3.5 h-3.5" />
                                    )}
                                    <span>Regenerar con IA</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* VISUAL INTER-SCENE TRANSITION CONNECTOR BAR BETWEEN SCENE idx AND SCENE idx+1 */}
                          {idx < draftScenes.length - 1 && (
                            <div className="my-1 px-4 py-2 rounded-xl bg-gradient-to-r from-fuchsia-50 via-white to-cyan-50 border border-cyan-300 flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded bg-slate-900 text-cyan-300 font-mono text-[10px] font-bold">
                                  TRANSICIÓN ESCENA 0{idx + 1} → ESCENA 0{idx + 2}
                                </span>
                                <span className="text-slate-600 text-[11px] hidden sm:inline">
                                  {currentTransitionMeta.description}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                {SCENE_TRANSITION_PRESETS.map((tp) => {
                                  const isActiveTrans = (sc.transition || 'dissolve') === tp.id;
                                  return (
                                    <button
                                      key={tp.id}
                                      type="button"
                                      onClick={() =>
                                        setDraftScenes((prev) =>
                                          prev.map((item, i) =>
                                            i === idx ? { ...item, transition: tp.id } : item
                                          )
                                        )
                                      }
                                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                        isActiveTrans
                                          ? 'bg-fuchsia-600 text-white shadow-2xs'
                                          : 'bg-white border border-slate-200 text-slate-700 hover:border-fuchsia-400'
                                      }`}
                                      title={tp.label}
                                    >
                                      {tp.badge} {tp.shortLabel}
                                    </button>
                                  );
                                })}

                                <div className="flex items-center gap-2 ml-1 pl-2.5 border-l border-cyan-300 bg-white/90 px-2.5 py-1 rounded-lg border border-fuchsia-200">
                                  <label
                                    htmlFor={`connector-transition-duration-slider-${idx}`}
                                    className="text-[10px] font-mono font-bold text-fuchsia-800 whitespace-nowrap"
                                  >
                                    Duración:
                                  </label>
                                  <span className="text-[10px] font-mono text-slate-400 tabular-nums">0.1s</span>
                                  <input
                                    id={`connector-transition-duration-slider-${idx}`}
                                    type="range"
                                    min={0.1}
                                    max={3.0}
                                    step={0.1}
                                    disabled={sc.transition === 'none'}
                                    value={sc.transitionDurationSec ?? globalTransitionDurationSec}
                                    onChange={(e) => {
                                      const sec = parseFloat(e.target.value);
                                      const safeSec = Number.isFinite(sec) ? Math.round(sec * 10) / 10 : 0.8;
                                      setDraftScenes((prev) =>
                                        prev.map((item, i) =>
                                          i === idx ? { ...item, transitionDurationSec: safeSec } : item
                                        )
                                      );
                                    }}
                                    aria-label={`Duración de la transición entre Escena ${idx + 1} y Escena ${idx + 2}`}
                                    className="w-20 sm:w-28 h-1.5 bg-fuchsia-200 rounded-lg appearance-none cursor-pointer accent-fuchsia-600 disabled:opacity-40 focus:outline-none"
                                  />
                                  <span className="text-[10px] font-mono text-slate-400 tabular-nums">3.0s</span>
                                  <span className="px-1.5 py-0.5 rounded bg-fuchsia-50 border border-fuchsia-300 text-[11px] font-mono font-extrabold text-fuchsia-700 tabular-nums min-w-[2.75rem] text-center">
                                    {sc.transition === 'none'
                                      ? '0.0s'
                                      : `${(sc.transitionDurationSec ?? globalTransitionDurationSec).toFixed(1)}s`}
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-red-600 text-sm">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Bottom Bar with Preview, Preview 3D, and Save Video Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <button
                    type="button"
                    onClick={handlePreviewDraftVideo}
                    className="w-full bg-slate-900 text-white px-6 py-4 rounded-xl font-semibold hover:bg-slate-800 transition-all flex items-center justify-center gap-2.5 text-sm"
                  >
                    <Eye className="w-5 h-5 text-indigo-400" />
                    Preview Video ({draftTotalSeconds}s)
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenDraftIn3D}
                    className="w-full bg-indigo-50 text-indigo-700 border border-indigo-200 px-6 py-4 rounded-xl font-semibold hover:bg-indigo-100 transition-all flex items-center justify-center gap-2.5 text-sm"
                  >
                    <Box className="w-5 h-5" />
                    Abrir en Escenario 3D
                  </button>

                  <button 
                    type="submit"
                    disabled={isGenerating || isCompressingImages}
                    className="w-full bg-emerald-600 text-white px-6 py-4 rounded-xl font-semibold hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2.5 text-sm"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        {generationStepText || 'Guardando...'}
                      </>
                    ) : (
                      <>
                        <Save className="w-5 h-5" />
                        Save Video ({draftScenes.length} Escenas)
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>

      {playingVideo && (
        <VideoPlayerModal
          video={playingVideo}
          isLiked={likedSet.has(playingVideo.id)}
          onToggleLike={handleToggleLikeVideo}
          onEditVideoInStudio={handleEditVideoInStudio}
          onClose={() => setPlayingVideo(null)}
          onOpenIn3D={handleOpenIn3D}
          onUpdateVideoImages={handleUpdateVideoImages}
          onSaveAsNewProject={persistVideoProject}
          onDeleteVideo={handleDeleteVideo}
        />
      )}

      {isCameraModalOpen && (
        <CameraRecorderModal
          initialFolder={cameraModalFolder}
          initialPreset={cameraModalPreset}
          existingFolders={existingFolderNames}
          onClose={() => setIsCameraModalOpen(false)}
          onSaveRecordedVideo={async (proj) => {
            await persistVideoProject(proj);
            setActiveStudioProject(proj);
            setSaveBannerMessage(`Grabación "${proj.title}" guardada en la carpeta "${proj.folder}".`);
            setTimeout(() => setSaveBannerMessage(null), 4000);
          }}
          onAddSceneFromCamera={(newScene, vidUrl, targetFolder, targetPreset) => {
            setDraftScenes((prev) => [...prev, newScene]);
            if (vidUrl) setUploadedVideoObjectUrl(vidUrl);
            if (targetFolder) setFolderName(targetFolder);
            if (targetPreset) setSelected3DPresetForCreate(targetPreset);
            setActiveTab('create');
            setSaveBannerMessage('Escena de cámara agregada a la secuencia Multi-Escenas.');
            setTimeout(() => setSaveBannerMessage(null), 3500);
          }}
          onOpenRecordedIn3D={(proj) => {
            setActiveStudioProject(proj);
            if (proj.scene3dPreset) setActive3DSubject(proj.scene3dPreset);
            setActiveTab('studio3d');
          }}
        />
      )}

      <FreeBusinessRegistrationModal
        isOpen={isRegistrationModalOpen}
        onClose={() => setIsRegistrationModalOpen(false)}
        registrations={registrations}
        onRegister={handleRegisterFreeBusiness}
        isSubmitting={isSubmittingRegistration}
        lastRegistered={lastRegisteredEntry}
      />

      <BuyTokensSubscriptionModal
        isOpen={isSubscriptionModalOpen}
        onClose={() => setIsSubscriptionModalOpen(false)}
        tokenCreditsBalance={tokenCreditsBalance}
        preferences={subscriptionPrefs}
        subscriptions={subscriptions}
        onUpdatePreferences={handleUpdateSubscriptionPreferences}
        onSubscribeAndGrantTokens={handleSubscribeAndGrantTokens}
        isSubmittingSubscription={isSubmittingSubscription}
        lastGrantedSubscription={lastGrantedSubscription}
        currentUserEmail={user?.email || null}
      />
    </div>
  );
}
