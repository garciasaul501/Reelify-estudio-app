import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Download,
  Film,
  Heart,
  Image as ImageIcon,
  Layers,
  Loader2,
  Pause,
  Play,
  Search,
  Sparkles,
  Upload,
  UserCheck,
  Volume2,
  X,
  AlertCircle,
  Box,
} from 'lucide-react';
import type { SceneItem, SubjectPresetId } from './Studio3DScene';

// 4 New Hollywood Real Cinema Actor Avatars
import actorElenaImg from '../assets/images/actor_elena_cinema_1798364645814.jpg';
import actorMarcusImg from '../assets/images/actor_marcus_cinema_1798364648582.jpg';
import actorHanaImg from '../assets/images/actor_hana_cinema_1798364648663.jpg';
import actorLucasImg from '../assets/images/actor_lucas_cinema_1798364647493.jpg';

// 4 Existing Studio Presenter Real Avatars
import sofiaAvatarImg from '../assets/images/avatar_sofia_exec_1798357227731.jpg';
import mateoAvatarImg from '../assets/images/avatar_mateo_creator_1798357228669.jpg';
import valeriaAvatarImg from '../assets/images/avatar_valeria_anchor_1798357228933.jpg';
import diegoAvatarImg from '../assets/images/avatar_diego_mentor_1798357230208.jpg';

// 8 Master AI Cinema Photography Plates
import plateCyberpunkImg from '../assets/images/cinema_cyberpunk_tokyo_1798364653039.jpg';
import platePenthouseImg from '../assets/images/cinema_luxury_penthouse_1798364648867.jpg';
import plateMarsImg from '../assets/images/cinema_mars_orbital_1798364651343.jpg';
import plateSupercarImg from '../assets/images/cinema_alpine_supercar_1798364651019.jpg';
import plateParisImg from '../assets/images/cinema_paris_fashion_1798364676600.jpg';
import plateDesertImg from '../assets/images/cinema_golden_desert_1798364675411.jpg';
import plateOceanImg from '../assets/images/cinema_ocean_biolum_1798364677306.jpg';
import plateNoirImg from '../assets/images/cinema_noir_street_1798364678374.jpg';

export interface CinemaProjectExportPayload {
  title: string;
  prompt: string;
  actorName: string;
  backdropImageUrl: string;
  actorImageUrl: string;
  aspectRatio: '16:9' | '9:16';
  scenes: SceneItem[];
  videoBlobUrl?: string;
}

interface CinemaGalleryStudioProps {
  onExportCinemaProject: (payload: CinemaProjectExportPayload) => Promise<void>;
  onOpen3DStageWithScenes: (payload: CinemaProjectExportPayload) => void;
}

type StudioSubView = 'gallery' | 'actors' | 'director';
type CameraMoveId = 'dolly-in' | 'anamorphic-pan' | 'crane-reveal' | 'handheld' | 'orbit-zoom';
type LutId = 'kodak2383' | 'teal-orange' | 'cyber-neon' | 'noir-bw' | 'golden-imax' | 'bleach-bypass';

interface RealActorAvatar {
  id: string;
  name: string;
  archetype: string;
  genre: string;
  defaultVoice: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
  actingStyle: string;
  imageUrl: string;
}

interface CinemaLutSpec {
  id: LutId;
  name: string;
  cssFilter: string;
  overlayTint: string;
}

interface GalleryPhotoItem {
  id: number;
  code: string;
  title: string;
  category: string;
  imageUrl: string;
  lutId: LutId;
  lutName: string;
  cssFilter: string;
  objectPosition: string;
  cameraRig: string;
  lens: string;
  lighting: string;
  prompt: string;
  recommended3DPreset: SubjectPresetId;
}

interface DirectorShot {
  shotLabel: string;
  cameraMove: string;
  lens: string;
  visualAction: string;
  subtitleCue: string;
  durationSec: number;
}

const CINEMA_LUTS: CinemaLutSpec[] = [
  {
    id: 'kodak2383',
    name: 'Kodak 2383 Cine',
    cssFilter: 'contrast(1.12) saturate(1.14) sepia(0.08)',
    overlayTint: 'rgba(245, 158, 11, 0.08)',
  },
  {
    id: 'teal-orange',
    name: 'Teal & Amber Hollywood',
    cssFilter: 'contrast(1.18) saturate(1.22) hue-rotate(-6deg)',
    overlayTint: 'rgba(6, 182, 212, 0.11)',
  },
  {
    id: 'cyber-neon',
    name: 'Blade Runner Neón',
    cssFilter: 'contrast(1.24) saturate(1.38) hue-rotate(12deg) brightness(0.96)',
    overlayTint: 'rgba(217, 70, 239, 0.13)',
  },
  {
    id: 'noir-bw',
    name: 'Kodak Double-X Noir',
    cssFilter: 'grayscale(1) contrast(1.38) brightness(0.95)',
    overlayTint: 'rgba(15, 23, 42, 0.12)',
  },
  {
    id: 'golden-imax',
    name: 'IMAX Golden Hour',
    cssFilter: 'contrast(1.08) saturate(1.26) sepia(0.22) brightness(1.04)',
    overlayTint: 'rgba(251, 146, 60, 0.14)',
  },
  {
    id: 'bleach-bypass',
    name: 'Bleach Bypass Thriller',
    cssFilter: 'contrast(1.32) saturate(0.62) brightness(0.97)',
    overlayTint: 'rgba(30, 58, 138, 0.12)',
  },
];

const REAL_ACTORS: RealActorAvatar[] = [
  {
    id: 'elena',
    name: 'Elena Vance',
    archetype: 'Protagonista Neo-Noir & Acción',
    genre: 'Thriller / Cyberpunk',
    defaultVoice: 'Kore',
    actingStyle: 'Intense, magnetic leading film actress with dramatic breath control',
    imageUrl: actorElenaImg,
  },
  {
    id: 'marcus',
    name: 'Marcus Sterling',
    archetype: 'Actor Principal Drama & Suspenso',
    genre: 'Cine Drama / Lujo',
    defaultVoice: 'Fenrir',
    actingStyle: 'Deep, authoritative Hollywood actor with calm dramatic tension',
    imageUrl: actorMarcusImg,
  },
  {
    id: 'hana',
    name: 'Hana Takahashi',
    archetype: 'Heroína Sci-Fi & Futurismo',
    genre: 'Sci-Fi / Estación Orbital',
    defaultVoice: 'Zephyr',
    actingStyle: 'Focused, poised sci-fi commander speaking with crisp cinematic clarity',
    imageUrl: actorHanaImg,
  },
  {
    id: 'lucas',
    name: 'Lucas Moretti',
    archetype: 'Explorador Épico & Aventura',
    genre: 'IMAX Aventura / Desierto',
    defaultVoice: 'Charon',
    actingStyle: 'Weathered, charismatic adventure protagonist with warm storytelling cadence',
    imageUrl: actorLucasImg,
  },
  {
    id: 'sofia',
    name: 'Sofía Mendoza',
    archetype: 'Directora Comercial & Marca VIP',
    genre: 'Comerciales / Penthouse',
    defaultVoice: 'Kore',
    actingStyle: 'Warm, refined luxury commercial lead',
    imageUrl: sofiaAvatarImg,
  },
  {
    id: 'mateo',
    name: 'Mateo Rivera',
    archetype: 'Creador Tech & Documental Moderno',
    genre: 'Documental / Viral',
    defaultVoice: 'Puck',
    actingStyle: 'Energetic, authentic documentary host',
    imageUrl: mateoAvatarImg,
  },
  {
    id: 'valeria',
    name: 'Valeria Cruz',
    archetype: 'Corresponsal Broadcast & Moda',
    genre: 'Editorial / París',
    defaultVoice: 'Zephyr',
    actingStyle: 'Poised, crisp international cinema presenter',
    imageUrl: valeriaAvatarImg,
  },
  {
    id: 'diego',
    name: 'Diego Morales',
    archetype: 'Mentor Ejecutivo & Tráiler',
    genre: 'Negocios / Épico',
    defaultVoice: 'Charon',
    actingStyle: 'Commanding executive film narrator',
    imageUrl: diegoAvatarImg,
  },
];

const MASTER_PLATES: Array<{
  titleStem: string;
  category: string;
  imageUrl: string;
  preset: SubjectPresetId;
  promptStem: string;
}> = [
  {
    titleStem: 'Neo-Tokyo Lluvia Neón',
    category: 'Cyberpunk Neón',
    imageUrl: plateCyberpunkImg,
    preset: 'drone',
    promptStem: 'Rain-soaked futuristic Tokyo boulevard, neon cyan & magenta reflections, volumetric fog',
  },
  {
    titleStem: 'Penthouse Manhattan Dorado',
    category: 'Arquitectura VIP',
    imageUrl: platePenthouseImg,
    preset: 'station',
    promptStem: 'Glass luxury penthouse overlooking skyline at sunset, warm amber sunbeams across dark marble',
  },
  {
    titleStem: 'Estación Orbital Marte',
    category: 'Sci-Fi & Espacio',
    imageUrl: plateMarsImg,
    preset: 'station',
    promptStem: 'Massive titanium orbital station viewport overlooking red Martian horizon and golden nebula',
  },
  {
    titleStem: 'Hiperauto Alpino Niebla',
    category: 'Lujo & Superautos',
    imageUrl: plateSupercarImg,
    preset: 'coupe',
    promptStem: 'Matte obsidian hypercar carving misty Swiss Alpine pass at dawn, sweeping headlights',
  },
  {
    titleStem: 'Alta Costura París Nocturno',
    category: 'Moda Editorial',
    imageUrl: plateParisImg,
    preset: 'sculpture',
    promptStem: 'Grand Parisian sandstone colonnade at blue hour twilight, tungsten spotlights on wet cobblestones',
  },
  {
    titleStem: 'Dunas Doradas IMAX',
    category: 'Paisajes Épicos',
    imageUrl: plateDesertImg,
    preset: 'drone',
    promptStem: 'Towering golden Sahara sand dunes at sunset, windblown sand trails, sweeping IMAX vista',
  },
  {
    titleStem: 'Caverna Oceánica Bioluminiscente',
    category: 'Océano & Aventura',
    imageUrl: plateOceanImg,
    preset: 'protein',
    promptStem: 'Underwater turquoise cavern illuminated by surface god-rays and glowing cyan bioluminescence',
  },
  {
    titleStem: 'Avenida Detective Noir 1950',
    category: 'Cine Neo-Noir',
    imageUrl: plateNoirImg,
    preset: 'coupe',
    promptStem: 'Moody 1950s rainy cobblestone avenue with glowing golden streetlamps, steam and classic sedan',
  },
  {
    titleStem: 'Retrato Elena Balcón Neón',
    category: 'Retratos & Actores',
    imageUrl: actorElenaImg,
    preset: 'station',
    promptStem: 'Leading actress Elena in black leather trench coat on rain-slicked neon city balcony',
  },
  {
    titleStem: 'Retrato Marcus Estudio Rembrandt',
    category: 'Retratos & Actores',
    imageUrl: actorMarcusImg,
    preset: 'sculpture',
    promptStem: 'Dramatic Rembrandt portrait of actor Marcus in charcoal wool coat, warm rim light',
  },
  {
    titleStem: 'Retrato Hana Puente Estelar',
    category: 'Sci-Fi & Espacio',
    imageUrl: actorHanaImg,
    preset: 'station',
    promptStem: 'Sci-fi heroine Hana with cyan holographic reflections on spacecraft command deck',
  },
  {
    titleStem: 'Retrato Lucas Horizonte Desierto',
    category: 'Paisajes Épicos',
    imageUrl: actorLucasImg,
    preset: 'drone',
    promptStem: 'Adventure protagonist Lucas at golden hour sunset in dramatic desert canyon mountains',
  },
  {
    titleStem: 'Comercial Sofía Estudio 4K',
    category: 'Comerciales 4K',
    imageUrl: sofiaAvatarImg,
    preset: 'station',
    promptStem: 'Executive luxury studio commercial framing with soft key light and shallow depth of field',
  },
  {
    titleStem: 'Escena Mateo Podcast Neón',
    category: 'Comerciales 4K',
    imageUrl: mateoAvatarImg,
    preset: 'drone',
    promptStem: 'Modern creator studio cinematography with moody cyan & magenta practical backlight',
  },
  {
    titleStem: 'Editorial Valeria Broadcast',
    category: 'Moda Editorial',
    imageUrl: valeriaAvatarImg,
    preset: 'sculpture',
    promptStem: 'Crisp international broadcast cinema still with balanced architectural studio lighting',
  },
  {
    titleStem: 'Retrato Diego Mentor VIP',
    category: 'Arquitectura VIP',
    imageUrl: diegoAvatarImg,
    preset: 'coupe',
    promptStem: 'Warm mahogany & amber executive cinema portrait shot on 85mm anamorphic prime',
  },
];

const CAMERA_RIGS = [
  'ARRI Alexa 35',
  'RED V-Raptor 8K VV',
  'IMAX 70mm MSM 9802',
  'Panavision Millennium DXL2',
  'Sony VENICE 2 8K',
  'Hasselblad X2D 100C',
];

const LENS_SPECS = [
  '24mm Master Anamorphic f/1.9',
  '32mm Cooke Anamorphic f/2.3',
  '40mm Atlas Orion Anamorphic f/2',
  '50mm Panavision C-Series f/1.4',
  '65mm Zeiss Supreme Prime f/1.5',
  '85mm Leica Summilux-C f/1.4',
];

const LIGHTING_SETUPS = [
  'Luz volumétrica neblina + contra ámbar',
  'Rembrandt clave suave + rebote cian',
  'Hora dorada natural + destello anamórfico',
  'Chiaroscuro alto contraste + lluvia iluminada',
  'Tungsteno cálido + sombras azul noche',
  'Rayos de luz cenitales + bruma atmosférica',
];

const SHOT_ANGLE_LABELS = [
  'Plano General IMAX',
  'Plano Americano',
  'Primer Plano Anamórfico',
  'Contrapicado Heroico',
  'Plano Secuencia Dolly',
  'Detalle Cinematográfico',
  'Encuadre Simétrico',
  'Toma Aérea Drone',
];

const OBJECT_POSITIONS = [
  '50% 35%',
  '35% 40%',
  '65% 40%',
  '50% 20%',
  '42% 55%',
  '58% 30%',
];

const CATEGORIES = [
  'Todas (1,000)',
  'Cyberpunk Neón',
  'Sci-Fi & Espacio',
  'Lujo & Superautos',
  'Moda Editorial',
  'Retratos & Actores',
  'Paisajes Épicos',
  'Arquitectura VIP',
  'Cine Neo-Noir',
  'Océano & Aventura',
  'Comerciales 4K',
];

const CAMERA_MOVES: Array<{ id: CameraMoveId; label: string; desc: string }> = [
  { id: 'dolly-in', label: 'Dolly Push-In', desc: 'Acercamiento dramático lento hacia el actor' },
  { id: 'anamorphic-pan', label: 'Paneo Anamórfico', desc: 'Desplazamiento horizontal estilo película IMAX' },
  { id: 'crane-reveal', label: 'Grúa Cinema Reveal', desc: 'Descenso vertical majestuoso revelando el set' },
  { id: 'handheld', label: 'Cámara en Mano Acción', desc: 'Micro-movimiento orgánico estilo thriller' },
  { id: 'orbit-zoom', label: 'Órbita + Zoom 2.5D', desc: 'Paralaje cinematográfico entre fondo y actor' },
];

// Deterministic generator of 1,000 curated AI cinema photographs with unique IDs, LUTs, lenses & prompts
function build1000CinemaGallery(): GalleryPhotoItem[] {
  const items: GalleryPhotoItem[] = [];
  for (let i = 0; i < 1000; i++) {
    const plate = MASTER_PLATES[i % MASTER_PLATES.length];
    const lut = CINEMA_LUTS[Math.floor(i / MASTER_PLATES.length) % CINEMA_LUTS.length];
    const rig = CAMERA_RIGS[(i * 3 + 1) % CAMERA_RIGS.length];
    const lens = LENS_SPECS[(i * 5 + 2) % LENS_SPECS.length];
    const lighting = LIGHTING_SETUPS[(i * 7 + 3) % LIGHTING_SETUPS.length];
    const angle = SHOT_ANGLE_LABELS[(i * 2 + Math.floor(i / 16)) % SHOT_ANGLE_LABELS.length];
    const pos = OBJECT_POSITIONS[(i * 3) % OBJECT_POSITIONS.length];
    const code = `#${String(i + 1).padStart(4, '0')}`;

    items.push({
      id: i + 1,
      code,
      title: `${plate.titleStem} · ${angle}`,
      category: plate.category,
      imageUrl: plate.imageUrl,
      lutId: lut.id,
      lutName: lut.name,
      cssFilter: lut.cssFilter,
      objectPosition: pos,
      cameraRig: rig,
      lens,
      lighting,
      prompt: `${plate.promptStem}, ${angle.toLowerCase()}, shot on ${rig} with ${lens}, ${lut.name} color grade, ${lighting.toLowerCase()}, 8K cinema still.`,
      recommended3DPreset: plate.preset,
    });
  }
  return items;
}

const PAGE_SIZE = 24;

export const CinemaGalleryStudio: React.FC<CinemaGalleryStudioProps> = ({
  onExportCinemaProject,
  onOpen3DStageWithScenes,
}) => {
  const all1000Photos = useMemo(() => build1000CinemaGallery(), []);

  const [subView, setSubView] = useState<StudioSubView>('gallery');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas (1,000)');
  const [selectedLutFilter, setSelectedLutFilter] = useState<string>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([1, 2, 3, 4, 9, 10]);
  const [page, setPage] = useState(1);
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhotoItem | null>(null);

  // --- Cinematography Studio State ---
  const [customActors, setCustomActors] = useState<RealActorAvatar[]>([]);
  const allActors = useMemo(() => [...customActors, ...REAL_ACTORS], [customActors]);
  const [selectedActorId, setSelectedActorId] = useState<string>('elena');
  const [selectedBackdrop, setSelectedBackdrop] = useState<GalleryPhotoItem>(all1000Photos[0]);
  const [cameraMove, setCameraMove] = useState<CameraMoveId>('dolly-in');
  const [activeLutId, setActiveLutId] = useState<LutId>('teal-orange');
  const [aspectMode, setAspectMode] = useState<'16:9' | '9:16'>('16:9');
  const [letterboxOn, setLetterboxOn] = useState(true);
  const [anamorphicFlareOn, setAnamorphicFlareOn] = useState(true);
  const [actorLayout, setActorLayout] = useState<'dramatic-side' | 'center-hero' | 'backdrop-only'>('dramatic-side');

  const [directorConcept, setDirectorConcept] = useState(
    'Escena cinematográfica nocturna donde nuestra protagonista revela el futuro del cine con inteligencia artificial y abre acceso exclusivo.'
  );
  const [filmTitle, setFilmTitle] = useState('Horizonte Neón · Escena 01');
  const [actorDialogue, setActorDialogue] = useState(
    'El cine cambió para siempre. Hoy no necesitas un estudio de millones de dólares para dirigir escenas inolvidables.'
  );
  const [directorShots, setDirectorShots] = useState<DirectorShot[]>([
    {
      shotLabel: 'PLANO 01 · ESTABLECIMIENTO',
      cameraMove: 'Dolly Push-In',
      lens: '24mm Anamorphic f/1.9',
      visualAction: 'Apertura panorámica sobre la ciudad bajo la lluvia con destellos anamórficos.',
      subtitleCue: 'EL CINE CAMBIÓ PARA SIEMPRE',
      durationSec: 4,
    },
    {
      shotLabel: 'PLANO 02 · PROTAGONISTA',
      cameraMove: 'Paneo Anamórfico',
      lens: '50mm Panavision f/1.4',
      visualAction: 'Acercamiento a la protagonista iluminada por luz cian y ámbar mirando a cámara.',
      subtitleCue: 'AVATARES REALES + 1,000 SETS 8K',
      durationSec: 4,
    },
    {
      shotLabel: 'PLANO 03 · CLÍMAX',
      cameraMove: 'Órbita + Zoom 2.5D',
      lens: '85mm Summilux f/1.4',
      visualAction: 'Paralaje envolvente combinando actor real, profundidad de campo y gradación Kodak 2383.',
      subtitleCue: 'DIRIGE TU PROPIA PELÍCULA CON IA',
      durationSec: 4,
    },
    {
      shotLabel: 'PLANO 04 · CIERRE',
      cameraMove: 'Grúa Cinema Reveal',
      lens: '32mm Cooke f/2.3',
      visualAction: 'Elevación lenta con barras cinematográficas 2.39:1 y llamada a la acción final.',
      subtitleCue: 'CREA Y MONETIZA HOY MISMO',
      durationSec: 4,
    },
  ]);

  const [isDirectingAI, setIsDirectingAI] = useState(false);
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  const [actorAudioUrl, setActorAudioUrl] = useState<string | null>(null);
  const [isPlayingCinema, setIsPlayingCinema] = useState(true);
  const [isRecordingCinema, setIsRecordingCinema] = useState(false);
  const [isSavingCinema, setIsSavingCinema] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const actorUploadRef = useRef<HTMLInputElement | null>(null);
  const cinemaCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const actorAudioRef = useRef<HTMLAudioElement | null>(null);
  const backdropImgObjRef = useRef<HTMLImageElement | null>(null);
  const actorImgObjRef = useRef<HTMLImageElement | null>(null);
  const animRef = useRef<number | null>(null);

  const activeActor = useMemo(
    () => allActors.find((a) => a.id === selectedActorId) || allActors[0],
    [allActors, selectedActorId]
  );

  const activeLut = useMemo(
    () => CINEMA_LUTS.find((l) => l.id === activeLutId) || CINEMA_LUTS[0],
    [activeLutId]
  );

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4200);
  };

  // Filtered 1,000 gallery items
  const filteredPhotos = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return all1000Photos.filter((item) => {
      if (selectedCategory !== 'Todas (1,000)' && item.category !== selectedCategory) return false;
      if (selectedLutFilter !== 'all' && item.lutId !== selectedLutFilter) return false;
      if (onlyFavorites && !favoriteIds.includes(item.id)) return false;
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.cameraRig.toLowerCase().includes(q) ||
        item.lens.toLowerCase().includes(q) ||
        item.lutName.toLowerCase().includes(q) ||
        item.prompt.toLowerCase().includes(q)
      );
    });
  }, [all1000Photos, searchTerm, selectedCategory, selectedLutFilter, onlyFavorites, favoriteIds]);

  const totalPages = Math.max(1, Math.ceil(filteredPhotos.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visiblePhotos = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredPhotos.slice(start, start + PAGE_SIZE);
  }, [filteredPhotos, currentPage]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, selectedCategory, selectedLutFilter, onlyFavorites]);

  // Preload active backdrop & actor images into HTMLImageElement refs for 60fps canvas rendering
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = selectedBackdrop.imageUrl;
    img.onload = () => {
      backdropImgObjRef.current = img;
    };
  }, [selectedBackdrop.imageUrl]);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = activeActor.imageUrl;
    img.onload = () => {
      actorImgObjRef.current = img;
    };
  }, [activeActor.imageUrl]);

  // Real-time 60fps Cinema Canvas Compositor (Backdrop + Camera Choreography + Real Actor + LUT + Flare + 2.39:1 Bars)
  useEffect(() => {
    if (subView !== 'director') return;
    const canvas = cinemaCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let startTs = performance.now();

    const drawFrame = (now: number) => {
      const elapsedSec = isPlayingCinema ? ((now - startTs) / 1000) % 16 : 2.5;
      const progress = elapsedSec / 16;
      const shotIdx = Math.min(directorShots.length - 1, Math.floor(progress * directorShots.length));
      const activeShot = directorShots[shotIdx] || directorShots[0];

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, w, h);

      // Compute camera motion transforms
      let bgScale = 1.08;
      let bgOffsetX = 0;
      let bgOffsetY = 0;
      let actorShiftX = 0;
      let actorScale = 1.0;

      if (cameraMove === 'dolly-in') {
        bgScale = 1.04 + 0.16 * Math.sin(progress * Math.PI);
        actorScale = 1.0 + 0.09 * Math.sin(progress * Math.PI);
      } else if (cameraMove === 'anamorphic-pan') {
        bgScale = 1.18;
        bgOffsetX = Math.sin(progress * Math.PI * 2) * (w * 0.06);
        actorShiftX = -bgOffsetX * 0.45;
      } else if (cameraMove === 'crane-reveal') {
        bgScale = 1.16;
        bgOffsetY = (0.5 - progress) * (h * 0.09);
        actorScale = 1.02 + 0.05 * progress;
      } else if (cameraMove === 'handheld') {
        bgScale = 1.12;
        bgOffsetX = Math.sin(elapsedSec * 3.7) * 5 + Math.cos(elapsedSec * 6.1) * 2.5;
        bgOffsetY = Math.cos(elapsedSec * 4.3) * 4;
        actorShiftX = bgOffsetX * 0.5;
      } else {
        // orbit-zoom 2.5D parallax
        bgScale = 1.14 + 0.08 * Math.sin(progress * Math.PI * 2);
        bgOffsetX = Math.sin(progress * Math.PI * 2) * (w * 0.045);
        actorShiftX = -Math.sin(progress * Math.PI * 2) * (w * 0.03);
      }

      // Draw graded backdrop plate
      const bgImg = backdropImgObjRef.current;
      ctx.save();
      ctx.filter = activeLut.cssFilter;
      if (bgImg && bgImg.naturalWidth > 0) {
        const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
        const canvasRatio = w / h;
        let drawW = w * bgScale;
        let drawH = h * bgScale;
        if (imgRatio > canvasRatio) {
          drawH = h * bgScale;
          drawW = drawH * imgRatio;
        } else {
          drawW = w * bgScale;
          drawH = drawW / imgRatio;
        }
        const dx = (w - drawW) / 2 + bgOffsetX;
        const dy = (h - drawH) / 2 + bgOffsetY;
        ctx.drawImage(bgImg, dx, dy, drawW, drawH);
      }
      ctx.restore();

      // Cinematic LUT tint + moody edge vignette
      ctx.fillStyle = activeLut.overlayTint;
      ctx.fillRect(0, 0, w, h);

      const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.22, w / 2, h / 2, w * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(2,6,23,0.62)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Composite Real Actor Avatar inside the Cinema Frame
      const actImg = actorImgObjRef.current;
      if (actImg && actImg.naturalWidth > 0 && actorLayout !== 'backdrop-only') {
        ctx.save();
        ctx.filter = activeLut.cssFilter;
        const cardH = (actorLayout === 'center-hero' ? h * 0.72 : h * 0.68) * actorScale;
        const cardW = cardH * (actImg.naturalWidth / actImg.naturalHeight);
        const cardX =
          actorLayout === 'center-hero'
            ? (w - cardW) / 2 + actorShiftX
            : w - cardW - w * 0.06 + actorShiftX;
        const cardY = h - cardH - (letterboxOn ? h * 0.1 : h * 0.04);

        // Soft glowing cinematic rim shadow behind actor frame
        ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
        ctx.shadowBlur = 32;
        ctx.beginPath();
        ctx.roundRect(cardX, cardY, cardW, cardH, 16);
        ctx.clip();
        ctx.drawImage(actImg, cardX, cardY, cardW, cardH);

        // Subtle rim-light inner sheen
        const rimGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
        rimGrad.addColorStop(0, 'rgba(34, 211, 238, 0.16)');
        rimGrad.addColorStop(0.5, 'rgba(0,0,0,0)');
        rimGrad.addColorStop(1, 'rgba(245, 158, 11, 0.18)');
        ctx.fillStyle = rimGrad;
        ctx.fillRect(cardX, cardY, cardW, cardH);
        ctx.restore();

        // Hairline cinema border around actor inset
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cardX, cardY, cardW, cardH, 16);
        ctx.stroke();
        ctx.restore();
      }

      // Optional Anamorphic Blue Horizontal Lens Flare
      if (anamorphicFlareOn) {
        const flareY = h * (0.28 + 0.04 * Math.sin(elapsedSec * 0.9));
        const flareX = w * (0.35 + 0.3 * Math.sin(progress * Math.PI));
        const flareGrad = ctx.createLinearGradient(0, flareY, w, flareY);
        flareGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        flareGrad.addColorStop(Math.max(0.05, Math.min(0.95, flareX / w)), 'rgba(125, 211, 252, 0.36)');
        flareGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = flareGrad;
        ctx.fillRect(0, flareY - 2, w, 4);
      }

      // 2.39:1 Anamorphic Cinema Letterbox Bars
      const barH = letterboxOn ? Math.round(h * 0.095) : 0;
      if (barH > 0) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, barH);
        ctx.fillRect(0, h - barH, w, barH);
      }

      // Top HUD Camera Slate Telemetry (subtle cinema viewfinder)
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `● REC 24FPS · ${selectedBackdrop.cameraRig.toUpperCase()} · ${activeLut.name.toUpperCase()}`,
        18,
        barH > 0 ? Math.max(22, barH * 0.62) : 26
      );
      ctx.textAlign = 'right';
      ctx.fillStyle = '#67e8f9';
      ctx.fillText(
        `${activeShot?.shotLabel || 'PLANO 01'} · ${activeActor.name.toUpperCase()}`,
        w - 18,
        barH > 0 ? Math.max(22, barH * 0.62) : 26
      );

      // Cinema Subtitle Cue along bottom
      const subText = (activeShot?.subtitleCue || actorDialogue.slice(0, 68)).toUpperCase();
      if (subText) {
        ctx.textAlign = 'center';
        ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
        const subY = letterboxOn ? h - barH * 0.34 : h - 26;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillText(subText, w / 2 + 1.5, subY + 1.5);
        ctx.fillStyle = '#fef08a';
        ctx.fillText(subText, w / 2, subY);
      }

      animRef.current = requestAnimationFrame(drawFrame);
    };

    animRef.current = requestAnimationFrame(drawFrame);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [
    subView,
    isPlayingCinema,
    cameraMove,
    activeLut,
    letterboxOn,
    anamorphicFlareOn,
    actorLayout,
    directorShots,
    selectedBackdrop.cameraRig,
    activeActor.name,
    actorDialogue,
  ]);

  const handleToggleFavorite = (id: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFavoriteIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleUsePhotoInCinema = (photo: GalleryPhotoItem) => {
    setSelectedBackdrop(photo);
    setActiveLutId(photo.lutId);
    setLightboxPhoto(null);
    setSubView('director');
    notify(`Fotografía ${photo.code} cargada como locación en tu Estudio de Cinematografía.`);
  };

  const handleDownloadGradedPhoto = (photo: GalleryPhotoItem) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = photo.imageUrl;
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || 1280;
      c.height = img.naturalHeight || 720;
      const cx = c.getContext('2d');
      if (!cx) return;
      cx.filter = photo.cssFilter;
      cx.drawImage(img, 0, 0, c.width, c.height);
      const a = document.createElement('a');
      a.href = c.toDataURL('image/jpeg', 0.94);
      a.download = `cinema_ai_${photo.code.replace('#', '')}_${photo.lutId}.jpg`;
      a.click();
      notify(`Fotografía ${photo.code} descargada en alta calidad.`);
    };
  };

  const handleUploadCustomActor = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const newActor: RealActorAvatar = {
        id: `custom-actor-${Date.now()}`,
        name: file.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'Actor Propio',
        archetype: 'Avatar Real Subido por Ti',
        genre: 'Personalizado / Cine',
        defaultVoice: 'Kore',
        actingStyle: 'Natural cinematic film actor with clear delivery',
        imageUrl: dataUrl,
      };
      setCustomActors((prev) => [newActor, ...prev]);
      setSelectedActorId(newActor.id);
      notify(`Actor real "${newActor.name}" agregado a tu elenco cinematográfico.`);
    };
    reader.readAsDataURL(file);
  };

  const handleRunAiDirector = async () => {
    setIsDirectingAI(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/cinema-director', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          concept: directorConcept,
          actorName: activeActor.name,
          actorRole: activeActor.archetype,
          backdropTitle: selectedBackdrop.title,
          cameraStyle: `${selectedBackdrop.cameraRig} · ${selectedBackdrop.lens}`,
          colorLut: activeLut.name,
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.shots)) {
        throw new Error(data.error || 'No se pudo generar la dirección cinematográfica.');
      }
      setFilmTitle(data.filmTitle || filmTitle);
      if (data.actorDialogue) setActorDialogue(data.actorDialogue);
      setDirectorShots(data.shots);
      notify('Secuencia cinematográfica de 4 planos dirigida por IA lista.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al conectar con el Director de Cine IA.');
    } finally {
      setIsDirectingAI(false);
    }
  };

  const handleGenerateActorVoice = async () => {
    if (!actorDialogue.trim()) return;
    setIsGeneratingVoice(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/voicelab-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: actorDialogue,
          voice: activeActor.defaultVoice,
          language: 'es-US',
          voiceDesignPrompt: activeActor.actingStyle,
          engine: 'flash',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || 'No se pudo generar la voz del actor.');
      }
      const bin = atob(data.audioBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes], { type: data.mimeType || 'audio/wav' }));
      setActorAudioUrl(url);
      setTimeout(() => {
        if (actorAudioRef.current) {
          actorAudioRef.current.src = url;
          actorAudioRef.current.play().catch(() => {});
        }
      }, 60);
      notify(`Voz actoral de ${activeActor.name} generada con Gemini 3.8 TTS.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al generar la voz cinematográfica.');
    } finally {
      setIsGeneratingVoice(false);
    }
  };

  const buildCinemaExportPayload = (videoBlobUrl?: string): CinemaProjectExportPayload => {
    const transitions: Array<'dissolve' | 'slide-left' | 'zoom-cut' | 'wipe-right'> = [
      'dissolve',
      'zoom-cut',
      'slide-left',
      'wipe-right',
    ];
    const scenes: SceneItem[] = directorShots.map((shot, idx) => ({
      description: `[${shot.shotLabel} · ${shot.cameraMove} · ${shot.lens}] ${shot.visualAction}`,
      duration: `${shot.durationSec}s`,
      imageUrl: idx % 2 === 0 ? selectedBackdrop.imageUrl : activeActor.imageUrl,
      scene3dPreset: selectedBackdrop.recommended3DPreset,
      overlayText: shot.subtitleCue,
      transition: transitions[idx % transitions.length],
      transitionDurationSec: 0.8,
    }));

    return {
      title: filmTitle || `${activeActor.name} · ${selectedBackdrop.title}`,
      prompt: `${directorConcept} | Actor: ${activeActor.name} | Set: ${selectedBackdrop.code} ${selectedBackdrop.title}`,
      actorName: activeActor.name,
      backdropImageUrl: selectedBackdrop.imageUrl,
      actorImageUrl: activeActor.imageUrl,
      aspectRatio: aspectMode,
      scenes,
      videoBlobUrl,
    };
  };

  const handleRecordCinemaClip = async () => {
    const canvas = cinemaCanvasRef.current;
    if (!canvas) return;
    setIsRecordingCinema(true);
    setIsPlayingCinema(true);
    setErrorMsg(null);
    try {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm',
      });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `${filmTitle.replace(/[^a-z0-9-_]+/gi, '_').toLowerCase()}_cinema.webm`;
        a.click();
        await onExportCinemaProject(buildCinemaExportPayload(blobUrl));
        setIsRecordingCinema(false);
        notify('Escena cinematográfica exportada y guardada en tu biblioteca.');
      };
      recorder.start();
      if (actorAudioRef.current && actorAudioUrl) {
        actorAudioRef.current.currentTime = 0;
        actorAudioRef.current.play().catch(() => {});
      }
      setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, 6500);
    } catch (err: any) {
      setIsRecordingCinema(false);
      setErrorMsg(err?.message || 'No se pudo grabar el video cinematográfico en este navegador.');
    }
  };

  const handleSaveToMultiScenes = async () => {
    setIsSavingCinema(true);
    try {
      await onExportCinemaProject(buildCinemaExportPayload());
      notify('Secuencia de 4 planos enviada a tu Biblioteca y Multi-Escenas.');
    } finally {
      setIsSavingCinema(false);
    }
  };

  return (
    <div className="space-y-6">
      <audio ref={actorAudioRef} className="hidden" />
      <input
        ref={actorUploadRef}
        type="file"
        accept="image/*"
        onChange={handleUploadCustomActor}
        className="hidden"
      />

      {/* TOP CINEMA STUDIO HERO */}
      <div className="rounded-2xl bg-slate-950 border border-slate-800 p-6 sm:p-7 text-white shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300">
              <Clapperboard className="w-4 h-4 text-cyan-400" />
              <span>Galería 1,000 Fotografías IA · 8 Avatares Reales · Dirección Cinematográfica IA</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Cine IA: 1,000 Fotografías de Estudio + Actores Reales
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Explora una colección curada de 1,000 fotografías cinematográficas con cámara ARRI/RED/IMAX y LUTs de Hollywood, elige un actor real (o sube tu foto) y dirige escenas anamórficas 2.39:1 con guion y voz neuronal IA.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => actorUploadRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-cyan-300" />
              <span>Subir Mi Actor Real</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('director')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-fuchsia-600 hover:brightness-110 text-slate-950 font-extrabold text-xs flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Film className="w-4 h-4" />
              <span>Abrir Estudio de Cinematografía</span>
            </button>
          </div>
        </div>

        {/* 3 PRIMARY SUB-VIEW TABS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            {
              id: 'gallery' as StudioSubView,
              title: 'Galería 1,000 Fotografías IA',
              sub: '10 colecciones · ARRI / IMAX / 6 LUTs',
              icon: ImageIcon,
            },
            {
              id: 'actors' as StudioSubView,
              title: `Avatares Reales (${allActors.length} Actores)`,
              sub: 'Elenco fotorrealista + sube tu foto',
              icon: UserCheck,
            },
            {
              id: 'director' as StudioSubView,
              title: 'Director de Cinematografía IA',
              sub: 'Cámara 2.39:1 + Voz Actoral + 4 Planos',
              icon: Clapperboard,
            },
          ].map((t) => {
            const Icon = t.icon;
            const active = subView === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubView(t.id)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-amber-500/25 to-fuchsia-600/25 border-amber-400 text-white'
                    : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
                  <Icon className={`w-4 h-4 ${active ? 'text-amber-300' : 'text-slate-400'}`} />
                  <span>{t.title}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{t.sub}</p>
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </span>
          <button type="button" onClick={() => setErrorMsg(null)} className="underline text-[11px]">
            Cerrar
          </button>
        </div>
      )}

      {toastMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ==================== VIEW 1: 1,000 AI PHOTOGRAPHY GALLERY ==================== */}
      {subView === 'gallery' && (
        <div className="space-y-4">
          {/* Search, Category & LUT Controls */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col md:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar entre 1,000 fotografías IA por #ID, cámara (ARRI, IMAX, RED), lente, estilo o escena..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 focus:bg-white py-2.5 pl-9 pr-3 text-xs text-slate-900"
                />
              </div>

              <select
                value={selectedLutFilter}
                onChange={(e) => setSelectedLutFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800"
              >
                <option value="all">Todos los LUTs de Cine (6)</option>
                {CINEMA_LUTS.map((l) => (
                  <option key={l.id} value={l.id}>
                    LUT: {l.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setOnlyFavorites((prev) => !prev)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  onlyFavorites
                    ? 'bg-rose-600 border-rose-600 text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Heart className="w-3.5 h-3.5" />
                <span>Favoritas ({favoriteIds.length})</span>
              </button>
            </div>

            {/* Category Bar */}
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Result Counter & Pagination Top */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
              <span>
                Mostrando{' '}
                <strong className="text-slate-900">
                  {filteredPhotos.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, filteredPhotos.length)}
                </strong>{' '}
                de <strong className="text-indigo-700">{filteredPhotos.length.toLocaleString()}</strong> fotografías IA
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white disabled:opacity-40 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Anterior</span>
                </button>
                <span className="px-2 font-mono text-xs font-bold text-slate-800">
                  Pág. {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white disabled:opacity-40 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <span>Siguiente</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* 1,000 PHOTO GRID (24 per page) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {visiblePhotos.map((photo) => {
              const isFav = favoriteIds.includes(photo.id);
              return (
                <div
                  key={photo.id}
                  onClick={() => setLightboxPhoto(photo)}
                  className="group bg-white border border-slate-200 hover:border-indigo-400 rounded-2xl overflow-hidden shadow-xs hover:shadow-lg transition-all cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-video bg-slate-950 overflow-hidden">
                    <img
                      src={photo.imageUrl}
                      alt={photo.title}
                      loading="lazy"
                      style={{
                        filter: photo.cssFilter,
                        objectPosition: photo.objectPosition,
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/80 text-cyan-300 font-mono text-[10px] font-bold">
                      {photo.code}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleToggleFavorite(photo.id, e)}
                      className={`absolute top-2 right-2 p-1.5 rounded-lg backdrop-blur-xs cursor-pointer ${
                        isFav ? 'bg-rose-600 text-white' : 'bg-slate-950/60 text-white hover:bg-rose-600'
                      }`}
                      title="Guardar favorita"
                    >
                      <Heart className="w-3.5 h-3.5" />
                    </button>
                    <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1 text-[10px] font-mono text-white/95">
                      <span className="px-2 py-0.5 rounded bg-slate-950/75 truncate">{photo.lutName}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-950/75 truncate">{photo.cameraRig}</span>
                    </div>
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                    <div>
                      <div className="text-[10px] font-mono font-bold uppercase text-indigo-600">
                        {photo.category}
                      </div>
                      <h3 className="text-xs font-extrabold text-slate-900 line-clamp-1 mt-0.5">
                        {photo.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{photo.lens}</p>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUsePhotoInCinema(photo);
                        }}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      >
                        <Clapperboard className="w-3 h-3 text-amber-300" />
                        <span>Crear Escena</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownloadGradedPhoto(photo);
                        }}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        title="Descargar fotografía"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Pagination Jump */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage(1)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 text-xs font-bold cursor-pointer"
            >
              Primera (#0001)
            </button>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 text-xs font-bold cursor-pointer"
            >
              ← Anterior
            </button>
            <span className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-mono text-xs font-bold">
              Página {currentPage} de {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 text-xs font-bold cursor-pointer"
            >
              Siguiente →
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(totalPages)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 text-xs font-bold cursor-pointer"
            >
              Última (#{String(filteredPhotos.length).padStart(4, '0')})
            </button>
          </div>
        </div>
      )}

      {/* ==================== VIEW 2: REAL ACTORS ROSTER ==================== */}
      {subView === 'actors' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Elenco de Avatares Reales para Escenas Cinematográficas
              </h2>
              <p className="text-xs text-slate-500">
                Selecciona cualquier actor fotorrealista o sube tu propia fotografía para protagonizar cualquiera de las 1,000 locaciones.
              </p>
            </div>
            <button
              type="button"
              onClick={() => actorUploadRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer shrink-0"
            >
              <Upload className="w-4 h-4 text-cyan-300" />
              <span>Subir Foto de Actor Real</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {allActors.map((actor) => {
              const selected = actor.id === selectedActorId;
              return (
                <div
                  key={actor.id}
                  className={`bg-white rounded-2xl overflow-hidden border transition-all flex flex-col ${
                    selected ? 'border-indigo-500 ring-2 ring-indigo-500/30 shadow-lg' : 'border-slate-200'
                  }`}
                >
                  <div className="relative aspect-[3/4] bg-slate-950 overflow-hidden">
                    <img src={actor.imageUrl} alt={actor.name} className="w-full h-full object-cover" />
                    <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1.5 rounded-xl bg-slate-950/80 text-white">
                      <div className="text-xs font-extrabold">{actor.name}</div>
                      <div className="text-[10px] text-cyan-300 font-mono">{actor.genre}</div>
                    </div>
                  </div>
                  <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-slate-800">{actor.archetype}</div>
                      <div className="text-[11px] text-slate-500">Voz Neural: {actor.defaultVoice}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedActorId(actor.id);
                        setSubView('director');
                        notify(`Actor "${actor.name}" seleccionado para rodar tu escena.`);
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Clapperboard className="w-3.5 h-3.5 text-amber-300" />
                      <span>Dirigir Escena con {actor.name.split(' ')[0]}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== VIEW 3: AI CINEMATOGRAPHY DIRECTOR STUDIO ==================== */}
      {subView === 'director' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT: LIVE ANAMORPHIC MONITOR + CONTROLS */}
          <div className="xl:col-span-7 space-y-4">
            <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 sm:p-5 text-white space-y-4 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                    <Camera className="w-4 h-4" />
                    <span>Monitor de Rodaje Anamórfico · {filmTitle}</span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Set {selectedBackdrop.code} ({selectedBackdrop.title}) · Actor: {activeActor.name}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsPlayingCinema((p) => !p)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {isPlayingCinema ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlayingCinema ? 'Pausar' : 'Reproducir'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAspectMode((m) => (m === '16:9' ? '9:16' : '16:9'))}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-mono text-xs font-bold cursor-pointer"
                  >
                    {aspectMode}
                  </button>
                </div>
              </div>

              {/* 60FPS CINEMA COMPOSITOR CANVAS */}
              <div className="flex justify-center bg-black rounded-xl overflow-hidden border border-slate-800">
                <canvas
                  ref={cinemaCanvasRef}
                  width={aspectMode === '16:9' ? 960 : 540}
                  height={aspectMode === '16:9' ? 540 : 960}
                  className={aspectMode === '16:9' ? 'w-full h-auto block' : 'w-full max-w-xs h-auto block'}
                />
              </div>

              {/* Quick Optical / Cinema Toggles */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLetterboxOn((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                      letterboxOn
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    Barras 2.39:1
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnamorphicFlareOn((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                      anamorphicFlareOn
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    Destello Anamórfico
                  </button>
                  <select
                    value={actorLayout}
                    onChange={(e) => setActorLayout(e.target.value as any)}
                    className="rounded-lg bg-slate-900 border border-slate-700 text-slate-200 px-2.5 py-1.5 text-xs font-bold"
                  >
                    <option value="dramatic-side">Actor Lateral Pro</option>
                    <option value="center-hero">Actor Plano Central</option>
                    <option value="backdrop-only">Solo Paisaje / Set</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setSubView('gallery')}
                  className="text-cyan-300 hover:text-cyan-200 text-xs font-bold underline cursor-pointer"
                >
                  Cambiar Set (1,000 Fotos)
                </button>
              </div>

              {/* Action Row: Record Video, Send to Multi-Scenes, Open 3D Stage */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isRecordingCinema}
                  onClick={handleRecordCinemaClip}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:brightness-110 disabled:opacity-60 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isRecordingCinema ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>{isRecordingCinema ? 'Renderizando Cine...' : 'Exportar Video Cine'}</span>
                </button>

                <button
                  type="button"
                  disabled={isSavingCinema}
                  onClick={handleSaveToMultiScenes}
                  className="py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isSavingCinema ? <Loader2 className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />}
                  <span>Guardar 4 Planos</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpen3DStageWithScenes(buildCinemaExportPayload())}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Box className="w-4 h-4" />
                  <span>Abrir en Estudio 3D</span>
                </button>
              </div>
            </div>

            {/* 4-SHOT HOLLYWOOD STORYBOARD BREAKDOWN */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Planos de Cinematografía Dirigidos por IA ({directorShots.length})
                </h3>
                <span className="text-[11px] font-mono text-indigo-600 font-bold">Listos para Multi-Escenas</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {directorShots.map((shot, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono font-bold text-indigo-700">
                      <span>{shot.shotLabel}</span>
                      <span>{shot.durationSec}s · {shot.cameraMove}</span>
                    </div>
                    <p className="text-xs text-slate-800 leading-relaxed">{shot.visualAction}</p>
                    <div className="text-[11px] font-bold text-amber-700 pt-0.5">
                      Subtítulo: “{shot.subtitleCue}”
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: ACTOR PICKER, CAMERA CHOREOGRAPHY, LUTS & AI DIRECTOR */}
          <div className="xl:col-span-5 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">1. Elige tu Actor Real</h3>
                <button
                  type="button"
                  onClick={() => actorUploadRef.current?.click()}
                  className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  + Subir Foto Propia
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {allActors.slice(0, 8).map((actor) => (
                  <button
                    key={actor.id}
                    type="button"
                    onClick={() => setSelectedActorId(actor.id)}
                    className={`rounded-xl overflow-hidden border-2 transition-all cursor-pointer text-left ${
                      actor.id === selectedActorId
                        ? 'border-indigo-600 ring-2 ring-indigo-500/30'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <img src={actor.imageUrl} alt={actor.name} className="w-full aspect-square object-cover" />
                    <div className="px-1.5 py-1 text-[10px] font-bold text-slate-800 truncate bg-white">
                      {actor.name.split(' ')[0]}
                    </div>
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-extrabold text-slate-900">
                  2. Movimiento de Cámara Cinematográfica
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {CAMERA_MOVES.map((cm) => (
                    <button
                      key={cm.id}
                      type="button"
                      onClick={() => setCameraMove(cm.id)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                        cameraMove === cm.id
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-950'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{cm.label}</div>
                      <div className="text-[10px] text-slate-500">{cm.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-extrabold text-slate-900">3. Gradación de Color (Film LUT)</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {CINEMA_LUTS.map((lut) => (
                    <button
                      key={lut.id}
                      type="button"
                      onClick={() => setActiveLutId(lut.id)}
                      className={`py-2 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                        activeLutId === lut.id
                          ? 'bg-slate-900 border-slate-900 text-amber-300'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {lut.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* AI Director Prompt */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block text-xs font-extrabold text-slate-900">
                  4. Idea de Tu Escena (Director Cinematográfico IA)
                </label>
                <textarea
                  rows={3}
                  value={directorConcept}
                  onChange={(e) => setDirectorConcept(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-800"
                />
                <button
                  type="button"
                  disabled={isDirectingAI}
                  onClick={handleRunAiDirector}
                  className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-indigo-600 disabled:opacity-60 text-white font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isDirectingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-300" />}
                  <span>{isDirectingAI ? 'Dirigiendo Planos con IA...' : 'Dirigir 4 Planos + Diálogo con IA'}</span>
                </button>
              </div>

              {/* Actor Dialogue + Neural Voice */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block text-xs font-extrabold text-slate-900">
                  5. Diálogo del Actor ({activeActor.name}) + Voz Neuronal
                </label>
                <textarea
                  rows={2}
                  value={actorDialogue}
                  onChange={(e) => setActorDialogue(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-800"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isGeneratingVoice}
                    onClick={handleGenerateActorVoice}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:brightness-110 disabled:opacity-60 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isGeneratingVoice ? <Loader2 className="w-4 h-4 animate-spin" /> : <Volume2 className="w-4 h-4" />}
                    <span>Generar Voz Actoral IA</span>
                  </button>
                  {actorAudioUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        if (actorAudioRef.current) {
                          actorAudioRef.current.currentTime = 0;
                          actorAudioRef.current.play().catch(() => {});
                        }
                      }}
                      className="px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      ▶ Oír
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== FULLSCREEN LIGHTBOX MODAL ==================== */}
      {lightboxPhoto && (
        <div
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full overflow-hidden text-white shadow-2xl"
          >
            <div className="relative aspect-video bg-black">
              <img
                src={lightboxPhoto.imageUrl}
                alt={lightboxPhoto.title}
                style={{
                  filter: lightboxPhoto.cssFilter,
                  objectPosition: lightboxPhoto.objectPosition,
                }}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="absolute top-3 right-3 p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-3 px-3 py-1 rounded-lg bg-slate-950/85 text-cyan-300 font-mono text-xs font-bold">
                {lightboxPhoto.code} · {lightboxPhoto.cameraRig} · {lightboxPhoto.lens}
              </div>
            </div>

            <div className="p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono text-amber-300 uppercase">{lightboxPhoto.category} · {lightboxPhoto.lutName}</span>
                  <h3 className="text-lg font-extrabold text-white">{lightboxPhoto.title}</h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDownloadGradedPhoto(lightboxPhoto)}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar .JPG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUsePhotoInCinema(lightboxPhoto)}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-fuchsia-600 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Clapperboard className="w-3.5 h-3.5" />
                    <span>Usar en Escena de Cine</span>
                  </button>
                </div>
              </div>
              <p className="text-xs text-slate-300 bg-slate-950/70 border border-slate-800 rounded-xl p-3 font-mono">
                {lightboxPhoto.prompt}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
