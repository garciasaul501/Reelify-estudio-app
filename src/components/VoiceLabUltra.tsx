import React, { useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Check,
  Download,
  Globe,
  Loader2,
  Mic,
  MicOff,
  Music,
  Pause,
  Play,
  Plus,
  Radio,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Volume2,
  Wand2,
  Zap,
  AlertCircle,
  Box,
  UserCheck,
} from 'lucide-react';

export interface VoiceLabTrackPayload {
  title: string;
  url: string;
  sourceLabel: string;
}

interface VoiceLabUltraProps {
  onSendAudioTo3DStage: (track: VoiceLabTrackPayload) => void;
  onOpenAvatarStudio: () => void;
  onOpenAutopilotPlans: () => void;
}

type VoiceLabTab = 'design' | 'podcast' | 'dubbing' | 'sfx';
type VoiceId = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

interface VoicePersonaPreset {
  id: string;
  name: string;
  category: string;
  baseVoice: VoiceId;
  stylePrompt: string;
  sampleLine: string;
}

interface PodcastLine {
  id: string;
  speaker: string;
  text: string;
  style: string;
}

interface GeneratedAudioClip {
  id: string;
  title: string;
  mode: string;
  url: string;
  createdAt: string;
  voiceInfo: string;
}

const VOICE_OPTIONS: Array<{ id: VoiceId; label: string; tone: string }> = [
  { id: 'Kore', label: 'Kore · Femenina Clara', tone: 'Comercial & Ventas' },
  { id: 'Zephyr', label: 'Zephyr · Femenina Broadcast', tone: 'Noticias & Narración' },
  { id: 'Puck', label: 'Puck · Masculina Dinámica', tone: 'Viral & Podcast' },
  { id: 'Charon', label: 'Charon · Masculina Ejecutiva', tone: 'Mentor & Corporativo' },
  { id: 'Fenrir', label: 'Fenrir · Masculina Profunda', tone: 'Tráiler & Documental' },
];

const LANGUAGES = [
  { code: 'es-US', label: 'Español Latino' },
  { code: 'es-ES', label: 'Español España' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'pt-BR', label: 'Português (Brasil)' },
  { code: 'fr-FR', label: 'Français' },
  { code: 'it-IT', label: 'Italiano' },
  { code: 'de-DE', label: 'Deutsch' },
  { code: 'ja-JP', label: '日本語 (Japanese)' },
  { code: 'ko-KR', label: '한국어 (Korean)' },
];

const VOICE_PERSONAS: VoicePersonaPreset[] = [
  {
    id: 'trailer-epic',
    name: 'Tráiler de Cine Épico',
    category: 'Cine / Anuncios',
    baseVoice: 'Fenrir',
    stylePrompt: 'Deep, gravelly cinematic movie trailer voice, slow dramatic pauses, high authority',
    sampleLine: '<breath> En un mundo donde la atención vale oro... solo las marcas con inteligencia artificial dominan el futuro.',
  },
  {
    id: 'viral-closer',
    name: 'Vendedora Viral TikTok',
    category: 'Ventas / Reels',
    baseVoice: 'Kore',
    stylePrompt: 'High-energy, warm, persuasive viral social media creator with crisp articulation and smile',
    sampleLine: '¡Espera un segundo! <gasp> ¿Sabías que puedes crear videos 3D y voces de estudio en menos de un minuto? Entra hoy a whop punto com.',
  },
  {
    id: 'podcast-natural',
    name: 'Host de Podcast Natural',
    category: 'Podcast / YouTube',
    baseVoice: 'Puck',
    stylePrompt: 'Friendly, charismatic conversational podcast host, natural cadence, authentic enthusiasm',
    sampleLine: 'Bienvenidos de vuelta <laugh> hoy les traigo una herramienta que literal deja atrás a las suscripciones caras de audio.',
  },
  {
    id: 'news-anchor',
    name: 'Presentadora Broadcast TV',
    category: 'Noticias / Marca',
    baseVoice: 'Zephyr',
    stylePrompt: 'Crisp, authoritative broadcast television news anchor, poised and articulate',
    sampleLine: 'Última hora en tecnología creativa: los nuevos estudios todo-en-uno combinan avatares, 3D y doblaje instantáneo en 10 idiomas.',
  },
  {
    id: 'executive-mentor',
    name: 'Mentor VIP de Negocios',
    category: 'Cursos / Coaching',
    baseVoice: 'Charon',
    stylePrompt: 'Calm, confident, trustworthy billionaire mentor voice, steady rhythmic cadence',
    sampleLine: '<breath> La diferencia entre trabajar duro y escalar tu negocio en automático está en el sistema que eliges hoy.',
  },
  {
    id: 'asmr-luxury',
    name: 'Susurro Lujo / ASMR',
    category: 'Lujo / Perfumes',
    baseVoice: 'Kore',
    stylePrompt: 'Soft, intimate, silky luxury commercial whisper, gentle close-mic studio presence',
    sampleLine: '<breath> Siente el detalle, la luz y el sonido perfecto... diseñado exclusivamente para destacar tu marca.',
  },
];

const EXPRESSIVE_TAGS = [
  { tag: '<breath>', label: '+ Respiración' },
  { tag: '<laugh>', label: '+ Risa Natural' },
  { tag: '<gasp>', label: '+ Sorpresa' },
  { tag: '|yeah|', label: '+ Reacción "Yeah"' },
  { tag: '|mhm|', label: '+ Asentir "Mhm"' },
];

type SfxPresetId =
  | 'whoosh-viral'
  | 'sub-impact'
  | 'glitch-cyber'
  | 'pop-ding'
  | 'cinema-riser'
  | 'heartbeat-tension'
  | 'lofi-ambience';

const SFX_PRESETS: Array<{
  id: SfxPresetId;
  name: string;
  desc: string;
  durationSec: number;
  badge: string;
}> = [
  {
    id: 'whoosh-viral',
    name: 'Whoosh Transición Viral',
    desc: 'Barrido de aire estéreo limpio para cortes rápidos en Reels y TikTok.',
    durationSec: 1.4,
    badge: 'TRANSICIÓN',
  },
  {
    id: 'sub-impact',
    name: 'Impacto Sub-Bass Cine',
    desc: 'Golpe grave cinematográfico estilo tráiler de Hollywood para ganchos.',
    durationSec: 2.2,
    badge: 'TRÁILER',
  },
  {
    id: 'glitch-cyber',
    name: 'Glitch Futurista IA',
    desc: 'Textura digital neón ideal para escenas 3D y revelar precios o ofertas.',
    durationSec: 1.6,
    badge: 'TECH / 3D',
  },
  {
    id: 'pop-ding',
    name: 'Pop + Ding Notificación',
    desc: 'Sonido brillante de retención para subtítulos y llamadas a la acción.',
    durationSec: 0.9,
    badge: 'RETENCIÓN',
  },
  {
    id: 'cinema-riser',
    name: 'Riser Épico de Clímax',
    desc: 'Subida progresiva de tensión de 3.5 segundos antes de una revelación.',
    durationSec: 3.5,
    badge: 'CLÍMAX',
  },
  {
    id: 'heartbeat-tension',
    name: 'Latido de Suspenso',
    desc: 'Pulso grave envolvente para storytelling dramático y anuncios de alto impacto.',
    durationSec: 3.2,
    badge: 'STORY',
  },
  {
    id: 'lofi-ambience',
    name: 'Cama Musical Lo-Fi Studio',
    desc: 'Acorde cálido ambiental de 5 segundos ideal como fondo detrás de tu voz.',
    durationSec: 5.0,
    badge: 'FONDO',
  },
];

function base64ToBlobUrl(base64: string, mimeType = 'audio/wav'): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

function encodeAudioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function synthesizeProceduralSfxWav(preset: SfxPresetId, durationSec: number): Blob {
  const sampleRate = 44100;
  const numFrames = Math.floor(sampleRate * durationSec);
  const left = new Float32Array(numFrames);
  const right = new Float32Array(numFrames);

  let noiseState = 1234567;
  const nextNoise = () => {
    noiseState = (noiseState * 16807) % 2147483647;
    return (noiseState / 1073741823.5) - 1;
  };

  let lpL = 0;
  let lpR = 0;

  for (let i = 0; i < numFrames; i++) {
    const t = i / sampleRate;
    const norm = i / numFrames;
    let sL = 0;
    let sR = 0;

    if (preset === 'whoosh-viral') {
      const env = Math.sin(Math.PI * norm) ** 1.6;
      const cutoff = 0.04 + 0.38 * Math.sin(Math.PI * norm);
      lpL += cutoff * (nextNoise() - lpL);
      lpR += cutoff * (nextNoise() - lpR);
      const tone = Math.sin(2 * Math.PI * (140 + 420 * norm) * t) * 0.16;
      sL = (lpL * 1.15 + tone) * env;
      sR = (lpR * 1.15 + tone * 0.9) * env;
    } else if (preset === 'sub-impact') {
      const env = Math.exp(-t * 2.1);
      const freq = 135 * Math.exp(-t * 5.2) + 34;
      const sub = Math.sin(2 * Math.PI * freq * t);
      const punch = Math.exp(-t * 28) * nextNoise() * 0.55;
      sL = (sub * 0.88 + punch) * env;
      sR = (sub * 0.88 + punch * 0.92) * env;
    } else if (preset === 'glitch-cyber') {
      const env = (1 - norm) ** 0.7;
      const stepFreq = [320, 980, 180, 1450, 520, 2100][Math.floor(t * 22) % 6];
      const bitGate = Math.sin(2 * Math.PI * 18 * t) > -0.25 ? 1 : 0.15;
      const sq = Math.sign(Math.sin(2 * Math.PI * stepFreq * t)) * 0.35;
      const fm = Math.sin(2 * Math.PI * stepFreq * t + Math.sin(2 * Math.PI * 65 * t) * 3.5) * 0.45;
      sL = (sq + fm + nextNoise() * 0.12) * env * bitGate;
      sR = (fm - sq * 0.6 + nextNoise() * 0.12) * env * bitGate;
    } else if (preset === 'pop-ding') {
      const popEnv = Math.exp(-t * 36);
      const pop = Math.sin(2 * Math.PI * (240 + 680 * Math.exp(-t * 30)) * t) * popEnv * 0.7;
      const dingEnv = Math.max(0, t - 0.08) > 0 ? Math.exp(-(t - 0.08) * 5.5) : 0;
      const ding =
        (Math.sin(2 * Math.PI * 1046.5 * t) * 0.55 + Math.sin(2 * Math.PI * 1567.98 * t) * 0.35) * dingEnv;
      sL = pop + ding;
      sR = pop + ding * 0.95;
    } else if (preset === 'cinema-riser') {
      const env = (norm ** 1.8) * (norm > 0.95 ? (1 - norm) / 0.05 : 1);
      const baseFreq = 55 * Math.pow(8.5, norm);
      const saw = ((t * baseFreq) % 1) * 2 - 1;
      const shimmer = Math.sin(2 * Math.PI * baseFreq * 2.01 * t);
      lpL += (0.03 + 0.3 * norm) * (nextNoise() - lpL);
      sL = (saw * 0.35 + shimmer * 0.4 + lpL * 0.45) * env;
      sR = (saw * 0.32 + Math.sin(2 * Math.PI * baseFreq * 1.99 * t) * 0.4 + lpL * 0.45) * env;
    } else if (preset === 'heartbeat-tension') {
      const beatCycle = t % 0.85;
      const pulse1 = Math.exp(-beatCycle * 16) * Math.sin(2 * Math.PI * 56 * beatCycle);
      const pulse2 =
        beatCycle > 0.22 ? Math.exp(-(beatCycle - 0.22) * 18) * Math.sin(2 * Math.PI * 48 * (beatCycle - 0.22)) : 0;
      const fadeOut = norm > 0.85 ? (1 - norm) / 0.15 : 1;
      const sig = (pulse1 * 0.9 + pulse2 * 0.65) * fadeOut;
      sL = sig;
      sR = sig * 0.96;
    } else {
      // lofi-ambience warm major-7 pad
      const env = Math.min(1, t / 0.6) * (norm > 0.8 ? (1 - norm) / 0.2 : 1);
      const freqs = [220, 277.18, 329.63, 415.3]; // Amaj7
      let chordL = 0;
      let chordR = 0;
      for (let fIdx = 0; fIdx < freqs.length; fIdx++) {
        const f = freqs[fIdx];
        const wobble = 1 + Math.sin(2 * Math.PI * (0.4 + fIdx * 0.12) * t) * 0.004;
        chordL += Math.sin(2 * Math.PI * f * wobble * t) * 0.18;
        chordR += Math.sin(2 * Math.PI * (f * 1.003) * wobble * t) * 0.18;
      }
      const vinyl = nextNoise() * 0.014;
      sL = (chordL + vinyl) * env;
      sR = (chordR + vinyl) * env;
    }

    left[i] = Math.max(-0.98, Math.min(0.98, sL));
    right[i] = Math.max(-0.98, Math.min(0.98, sR));
  }

  // Pack stereo PCM into a standard WAV Blob
  const numChannels = 2;
  const blockAlign = numChannels * 2;
  const dataSize = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);
  const writeStr = (o: number, s: string) => {
    for (let j = 0; j < s.length; j++) view.setUint8(o + j, s.charCodeAt(j));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let off = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = left[i];
    const r = right[i];
    view.setInt16(off, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(off + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    off += 4;
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export const VoiceLabUltra: React.FC<VoiceLabUltraProps> = ({
  onSendAudioTo3DStage,
  onOpenAvatarStudio,
  onOpenAutopilotPlans,
}) => {
  const [activeMode, setActiveMode] = useState<VoiceLabTab>('design');

  // --- Mode 1: Voice Design ---
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>('viral-closer');
  const [designVoice, setDesignVoice] = useState<VoiceId>('Kore');
  const [designLanguage, setDesignLanguage] = useState<string>('es-US');
  const [voiceDesignPrompt, setVoiceDesignPrompt] = useState<string>(VOICE_PERSONAS[1].stylePrompt);
  const [designText, setDesignText] = useState<string>(VOICE_PERSONAS[1].sampleLine);
  const [designEngine, setDesignEngine] = useState<'flash' | 'lite'>('flash');
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);

  // --- Mode 2: Multi-Speaker Podcast ---
  const [podcastTopic, setPodcastTopic] = useState(
    'Por qué usar un estudio de videos 3D + voces IA te ahorra $100/mes frente a ElevenLabs y HeyGen'
  );
  const [speakerAName, setSpeakerAName] = useState('Alex');
  const [speakerBName, setSpeakerBName] = useState('Sofia');
  const [speakerAVoice, setSpeakerAVoice] = useState<VoiceId>('Puck');
  const [speakerBVoice, setSpeakerBVoice] = useState<VoiceId>('Kore');
  const [podcastLines, setPodcastLines] = useState<PodcastLine[]>([
    {
      id: 'l-1',
      speaker: 'Alex',
      text: 'Bienvenidos al podcast <breath> hoy probamos el nuevo motor de voces ultra realistas con reacciones en vivo.',
      style: 'Enthusiastic, charismatic podcast host',
    },
    {
      id: 'l-2',
      speaker: 'Sofia',
      text: '|yeah| Lo increíble es que no necesitas pagar otra suscripción aparte: diseñas la voz, haces el doblaje y lo envías directo al escenario 3D <laugh>.',
      style: 'Warm, persuasive co-host with genuine smile',
    },
    {
      id: 'l-3',
      speaker: 'Alex',
      text: '|mhm| Exacto, y en menos de treinta segundos tienes un clip viral listo para publicar y monetizar.',
      style: 'Confident, energetic closing host',
    },
  ]);
  const [isWritingPodcastScript, setIsWritingPodcastScript] = useState(false);
  const [isGeneratingPodcast, setIsGeneratingPodcast] = useState(false);

  // --- Mode 3: Auto-Dubbing ---
  const [dubSourceText, setDubSourceText] = useState(
    'Hola emprendedores, hoy les presento nuestro estudio creativo con inteligencia artificial para crear videos virales en minutos.'
  );
  const [dubTargetLang, setDubTargetLang] = useState<string>('en-US');
  const [dubVoice, setDubVoice] = useState<VoiceId>('Kore');
  const [dubAudioBase64, setDubAudioBase64] = useState<string>('');
  const [dubAudioMime, setDubAudioMime] = useState<string>('audio/webm');
  const [dubFileName, setDubFileName] = useState<string>('');
  const [isRecordingMic, setIsRecordingMic] = useState(false);
  const [isDubbing, setIsDubbing] = useState(false);
  const [dubResultInfo, setDubResultInfo] = useState<{
    originalTranscript: string;
    translatedScript: string;
    targetLanguageLabel: string;
  } | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const dubFileInputRef = useRef<HTMLInputElement | null>(null);

  // --- Mode 4: Mastering Rack & Active Monitor ---
  const [activeClip, setActiveClip] = useState<GeneratedAudioClip | null>(null);
  const [historyClips, setHistoryClips] = useState<GeneratedAudioClip[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [eqPreset, setEqPreset] = useState<'flat' | 'podcast' | 'cinema' | 'radio'>('podcast');
  const [reverbWet, setReverbWet] = useState<number>(0.12);
  const [isExportingMaster, setIsExportingMaster] = useState(false);

  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const audioElemRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const lowShelfRef = useRef<BiquadFilterNode | null>(null);
  const highShelfRef = useRef<BiquadFilterNode | null>(null);
  const dryGainRef = useRef<GainNode | null>(null);
  const wetGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const spectrumCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 4200);
  };

  // Setup Web Audio mastering chain once the audio element plays
  const ensureAudioMasteringChain = () => {
    const audioEl = audioElemRef.current;
    if (!audioEl) return;
    if (!audioCtxRef.current) {
      const ctx = new AudioContext();
      const source = ctx.createMediaElementSource(audioEl);
      const lowShelf = ctx.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.value = 180;
      const highShelf = ctx.createBiquadFilter();
      highShelf.type = 'highshelf';
      highShelf.frequency.value = 3400;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.ratio.value = 4;

      // Studio impulse response reverb
      const convolver = ctx.createConvolver();
      const irLen = Math.floor(ctx.sampleRate * 1.1);
      const irBuffer = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const chData = irBuffer.getChannelData(ch);
        for (let i = 0; i < irLen; i++) {
          chData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.8);
        }
      }
      convolver.buffer = irBuffer;

      const dryGain = ctx.createGain();
      const wetGain = ctx.createGain();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;

      source.connect(lowShelf);
      lowShelf.connect(highShelf);
      highShelf.connect(compressor);

      compressor.connect(dryGain);
      compressor.connect(convolver);
      convolver.connect(wetGain);

      dryGain.connect(analyser);
      wetGain.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      sourceNodeRef.current = source;
      lowShelfRef.current = lowShelf;
      highShelfRef.current = highShelf;
      dryGainRef.current = dryGain;
      wetGainRef.current = wetGain;
      analyserRef.current = analyser;
    }

    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    applyMasteringParams();
  };

  const applyMasteringParams = () => {
    if (audioElemRef.current) {
      audioElemRef.current.playbackRate = playbackRate;
    }
    if (lowShelfRef.current && highShelfRef.current) {
      if (eqPreset === 'podcast') {
        lowShelfRef.current.gain.value = 4.5;
        highShelfRef.current.gain.value = 3.5;
      } else if (eqPreset === 'cinema') {
        lowShelfRef.current.gain.value = 7.0;
        highShelfRef.current.gain.value = 2.0;
      } else if (eqPreset === 'radio') {
        lowShelfRef.current.gain.value = -4.0;
        highShelfRef.current.gain.value = 6.5;
      } else {
        lowShelfRef.current.gain.value = 0;
        highShelfRef.current.gain.value = 0;
      }
    }
    if (dryGainRef.current && wetGainRef.current) {
      dryGainRef.current.gain.value = 1 - reverbWet * 0.4;
      wetGainRef.current.gain.value = reverbWet;
    }
  };

  useEffect(() => {
    applyMasteringParams();
  }, [playbackRate, eqPreset, reverbWet]);

  // Live spectrum visualizer loop
  useEffect(() => {
    const canvas = spectrumCanvasRef.current;
    if (!canvas) return;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    const renderFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx2d.fillStyle = '#020617';
      ctx2d.fillRect(0, 0, w, h);

      const barCount = 44;
      const barGap = 4;
      const barWidth = (w - barGap * (barCount - 1)) / barCount;

      let freqData: Uint8Array<ArrayBuffer> | null = null;
      if (analyserRef.current && isPlaying) {
        freqData = new Uint8Array(new ArrayBuffer(analyserRef.current.frequencyBinCount));
        analyserRef.current.getByteFrequencyData(freqData);
      }

      const now = performance.now() * 0.004;
      for (let i = 0; i < barCount; i++) {
        const raw = freqData ? freqData[Math.min(i, freqData.length - 1)] / 255 : 0;
        const idle = 0.08 + 0.06 * Math.sin(now + i * 0.35);
        const amp = isPlaying ? Math.max(0.1, raw) : idle;
        const barHeight = Math.max(6, amp * (h - 14));
        const x = i * (barWidth + barGap);
        const y = (h - barHeight) / 2;

        const grad = ctx2d.createLinearGradient(0, y, 0, y + barHeight);
        grad.addColorStop(0, '#22d3ee');
        grad.addColorStop(0.55, '#818cf8');
        grad.addColorStop(1, '#e879f9');
        ctx2d.fillStyle = grad;
        ctx2d.beginPath();
        ctx2d.roundRect(x, y, barWidth, barHeight, 4);
        ctx2d.fill();
      }

      animFrameRef.current = requestAnimationFrame(renderFrame);
    };

    animFrameRef.current = requestAnimationFrame(renderFrame);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying]);

  const registerAndPlayClip = (clip: GeneratedAudioClip) => {
    setActiveClip(clip);
    setHistoryClips((prev) => [clip, ...prev].slice(0, 14));
    setTimeout(() => {
      if (audioElemRef.current) {
        ensureAudioMasteringChain();
        audioElemRef.current.src = clip.url;
        audioElemRef.current.playbackRate = playbackRate;
        audioElemRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    }, 60);
  };

  const togglePlayPause = () => {
    const audioEl = audioElemRef.current;
    if (!audioEl || !activeClip) return;
    ensureAudioMasteringChain();
    if (audioEl.paused) {
      if (!audioEl.src) audioEl.src = activeClip.url;
      audioEl
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      audioEl.pause();
      setIsPlaying(false);
    }
  };

  // --- Actions ---
  const handleSelectPersona = (persona: VoicePersonaPreset) => {
    setSelectedPersonaId(persona.id);
    setDesignVoice(persona.baseVoice);
    setVoiceDesignPrompt(persona.stylePrompt);
    setDesignText(persona.sampleLine);
  };

  const handleGenerateDesignedVoice = async () => {
    if (!designText.trim()) {
      setStatusError('Escribe un guion para generar la voz.');
      return;
    }
    setIsGeneratingVoice(true);
    setStatusError(null);
    try {
      const res = await fetch('/api/ai/voicelab-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: designText,
          voice: designVoice,
          language: designLanguage,
          voiceDesignPrompt,
          engine: designEngine,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || 'Error al sintetizar la voz con Gemini 3.8 TTS.');
      }
      const url = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      const personaLabel = VOICE_PERSONAS.find((p) => p.id === selectedPersonaId)?.name || 'Voz Personalizada';
      registerAndPlayClip({
        id: `voice-${Date.now()}`,
        title: `${personaLabel} · ${designVoice}`,
        mode: 'Diseño de Voz IA',
        url,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        voiceInfo: `${data.model} · ${designLanguage}`,
      });
      showToast('Voz de estudio generada con éxito.');
    } catch (err: any) {
      setStatusError(err?.message || 'No se pudo generar la voz.');
    } finally {
      setIsGeneratingVoice(false);
    }
  };

  const handleWritePodcastScript = async () => {
    setIsWritingPodcastScript(true);
    setStatusError(null);
    try {
      const res = await fetch('/api/ai/voicelab-podcast-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: podcastTopic,
          speakerA: speakerAName,
          speakerB: speakerBName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.lines)) {
        throw new Error(data.error || 'No se pudo redactar el guion de podcast.');
      }
      setPodcastLines(
        data.lines.map((l: any, idx: number) => ({
          id: `pod-${Date.now()}-${idx}`,
          speaker: l.speaker,
          text: l.text,
          style: l.style,
        }))
      );
      showToast('Guion multi-voz redactado con IA.');
    } catch (err: any) {
      setStatusError(err?.message || 'Error al redactar el guion.');
    } finally {
      setIsWritingPodcastScript(false);
    }
  };

  const handleGeneratePodcastAudio = async () => {
    setIsGeneratingPodcast(true);
    setStatusError(null);
    try {
      const res = await fetch('/api/ai/voicelab-podcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          speakerAName,
          speakerBName,
          speakerAVoice,
          speakerBVoice,
          lines: podcastLines,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || 'Error al generar el podcast multi-voz.');
      }
      const url = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      registerAndPlayClip({
        id: `podcast-${Date.now()}`,
        title: `Podcast: ${speakerAName} & ${speakerBName}`,
        mode: 'Podcast Multi-Voz IA',
        url,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        voiceInfo: `gemini-3.8-flash-tts · ${speakerAVoice} + ${speakerBVoice}`,
      });
      showToast('Podcast de 2 voces generado en una sola pista de estudio.');
    } catch (err: any) {
      setStatusError(err?.message || 'No se pudo generar el podcast.');
    } finally {
      setIsGeneratingPodcast(false);
    }
  };

  const handleToggleMicRecord = async () => {
    if (isRecordingMic && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecordingMic(false);
      return;
    }
    setStatusError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          setDubAudioBase64(result);
          setDubAudioMime(blob.type || 'audio/webm');
          setDubFileName(`Grabación Micrófono (${Math.max(1, Math.round(blob.size / 1024))} KB)`);
          showToast('Audio grabado listo para transcribir y doblar con IA.');
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingMic(true);
    } catch {
      setStatusError('No se pudo acceder al micrófono. También puedes subir un archivo MP3/WAV o pegar texto.');
    }
  };

  const handleDubFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setStatusError('El archivo de audio supera los 10 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setDubAudioBase64(result);
      setDubAudioMime(file.type || 'audio/mp3');
      setDubFileName(file.name);
      showToast(`Audio "${file.name}" cargado para doblaje automático.`);
    };
    reader.readAsDataURL(file);
  };

  const handleRunAutoDubbing = async () => {
    setIsDubbing(true);
    setStatusError(null);
    const targetObj = LANGUAGES.find((l) => l.code === dubTargetLang) || LANGUAGES[2];
    try {
      const res = await fetch('/api/ai/voicelab-dub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: dubAudioBase64 || undefined,
          audioMimeType: dubAudioMime,
          sourceText: dubAudioBase64 ? undefined : dubSourceText,
          targetLanguageCode: targetObj.code,
          targetLanguageLabel: targetObj.label,
          voice: dubVoice,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || 'No se pudo completar el doblaje automático.');
      }
      setDubResultInfo({
        originalTranscript: data.originalTranscript,
        translatedScript: data.translatedScript,
        targetLanguageLabel: data.targetLanguageLabel,
      });
      const url = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      registerAndPlayClip({
        id: `dub-${Date.now()}`,
        title: `Doblaje → ${targetObj.label} (${dubVoice})`,
        mode: 'Doblaje IA',
        url,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        voiceInfo: `gemini-3.5-transcribe + gemini-3.8-tts`,
      });
      showToast(`Doblaje en ${targetObj.label} completado.`);
    } catch (err: any) {
      setStatusError(err?.message || 'Error en el doblaje automático.');
    } finally {
      setIsDubbing(false);
    }
  };

  const handleGenerateSfx = (preset: (typeof SFX_PRESETS)[number]) => {
    const blob = synthesizeProceduralSfxWav(preset.id, preset.durationSec);
    const url = URL.createObjectURL(blob);
    registerAndPlayClip({
      id: `sfx-${Date.now()}`,
      title: `SFX: ${preset.name}`,
      mode: 'Efecto SFX Studio',
      url,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      voiceInfo: `WAV Estéreo 44.1 kHz · ${preset.durationSec}s`,
    });
    showToast(`Efecto "${preset.name}" sintetizado en WAV de estudio.`);
  };

  // Offline render with EQ/Compressor/Speed applied so user downloads the mastered WAV!
  const handleDownloadMasteredWav = async () => {
    if (!activeClip) return;
    setIsExportingMaster(true);
    try {
      const response = await fetch(activeClip.url);
      const arrayBuf = await response.arrayBuffer();
      const tempCtx = new AudioContext();
      const decoded = await tempCtx.decodeAudioData(arrayBuf.slice(0));
      await tempCtx.close();

      const outLength = Math.max(1, Math.ceil((decoded.length / playbackRate) + decoded.sampleRate * 0.25));
      const offline = new OfflineAudioContext(decoded.numberOfChannels, outLength, decoded.sampleRate);
      const src = offline.createBufferSource();
      src.buffer = decoded;
      src.playbackRate.value = playbackRate;

      const lowShelf = offline.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.value = 180;
      const highShelf = offline.createBiquadFilter();
      highShelf.type = 'highshelf';
      highShelf.frequency.value = 3400;
      if (eqPreset === 'podcast') {
        lowShelf.gain.value = 4.5;
        highShelf.gain.value = 3.5;
      } else if (eqPreset === 'cinema') {
        lowShelf.gain.value = 7.0;
        highShelf.gain.value = 2.0;
      } else if (eqPreset === 'radio') {
        lowShelf.gain.value = -4.0;
        highShelf.gain.value = 6.5;
      }

      const comp = offline.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 4;

      src.connect(lowShelf);
      lowShelf.connect(highShelf);
      highShelf.connect(comp);
      comp.connect(offline.destination);
      src.start(0);

      const rendered = await offline.startRendering();
      const masteredBlob = encodeAudioBufferToWavBlob(rendered);
      const dlUrl = URL.createObjectURL(masteredBlob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = `${activeClip.title.replace(/[^a-z0-9-_]+/gi, '_').toLowerCase()}_mastered.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(dlUrl), 3000);
      showToast('Audio masterizado (.WAV) descargado.');
    } catch {
      // Direct fallback download if offline decode fails
      const a = document.createElement('a');
      a.href = activeClip.url;
      a.download = `${activeClip.title.replace(/[^a-z0-9-_]+/gi, '_').toLowerCase()}.wav`;
      a.click();
    } finally {
      setIsExportingMaster(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hidden mastering audio element */}
      <audio
        ref={audioElemRef}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        className="hidden"
      />

      {/* HERO BANNER */}
      <div className="rounded-2xl bg-slate-950 border border-slate-800 p-6 sm:p-7 text-white shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300">
              <AudioLines className="w-4 h-4 text-fuchsia-400" />
              <span>VoiceLab Ultra AI · Motor Gemini 3.8 Flash TTS + Transcribe + Masterización</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Estudio de Voces Ultra-Realistas, Podcasts y Doblaje IA
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Todo lo que ofrece ElevenLabs Pro y más, integrado directamente con tus videos 3D y avatares: diseña voces a medida con emociones reales, produce podcasts de 2 personas con reacciones humanas, dobla audio a 10 idiomas y masteriza en tiempo real.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAvatarStudio}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors"
            >
              <UserCheck className="w-4 h-4 text-fuchsia-400" />
              <span>Ir a Avatares IA</span>
            </button>
            <button
              type="button"
              onClick={onOpenAutopilotPlans}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Zap className="w-4 h-4 text-amber-300" />
              <span>Monetizar con Planes Mensuales</span>
            </button>
          </div>
        </div>

        {/* 4 STUDIO MODE TABS */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[
            {
              id: 'design' as VoiceLabTab,
              title: '1. Diseño de Voz Pro',
              sub: 'Actuación, acentos y emociones',
              icon: Wand2,
            },
            {
              id: 'podcast' as VoiceLabTab,
              title: '2. Podcast Multi-Voz',
              sub: '2 locutores + risas y reacciones',
              icon: Users,
            },
            {
              id: 'dubbing' as VoiceLabTab,
              title: '3. Doblaje IA (10 Idiomas)',
              sub: 'Micrófono o MP3 → otro idioma',
              icon: Globe,
            },
            {
              id: 'sfx' as VoiceLabTab,
              title: '4. Efectos SFX & Música',
              sub: 'Whoosh, Sub-Bass y Lo-Fi WAV',
              icon: Music,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveMode(tab.id)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-indigo-600/35 to-cyan-500/20 border-cyan-400 text-white shadow-md'
                    : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2 font-extrabold text-xs sm:text-sm">
                  <Icon className={`w-4 h-4 ${active ? 'text-cyan-300' : 'text-slate-400'}`} />
                  <span>{tab.title}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{tab.sub}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* ALERTS */}
      {statusError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{statusError}</span>
          </div>
          <button type="button" onClick={() => setStatusError(null)} className="text-rose-600 underline text-[11px]">
            Cerrar
          </button>
        </div>
      )}

      {statusToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{statusToast}</span>
        </div>
      )}

      {/* MAIN TWO-COLUMN WORKBENCH */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: ACTIVE TOOL WORKSPACE */}
        <div className="xl:col-span-7 space-y-5">
          {/* TAB 1: VOICE DESIGN STUDIO */}
          {activeMode === 'design' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Diseño de Voz Personalizada & Actuación IA
                  </h2>
                  <p className="text-xs text-slate-500">
                    Elige un personaje o describe exactamente la voz que imaginas (edad, acento, emoción, ritmo).
                  </p>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setDesignEngine('flash')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      designEngine === 'flash' ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    Ultra Expresiva (Flash TTS)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDesignEngine('lite')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      designEngine === 'lite' ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    Turbo Rápida (Lite TTS)
                  </button>
                </div>
              </div>

              {/* 6 Voice Persona Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {VOICE_PERSONAS.map((persona) => {
                  const selected = selectedPersonaId === persona.id;
                  return (
                    <button
                      key={persona.id}
                      type="button"
                      onClick={() => handleSelectPersona(persona)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold text-slate-900">{persona.name}</span>
                        <span className="text-[10px] font-mono font-bold text-indigo-600">{persona.baseVoice}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{persona.category}</p>
                    </button>
                  );
                })}
              </div>

              {/* Base Voice & Language Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Timbre Base Neuronal</label>
                  <select
                    value={designVoice}
                    onChange={(e) => setDesignVoice(e.target.value as VoiceId)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label} ({v.tone})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Idioma / Acento</label>
                  <select
                    value={designLanguage}
                    onChange={(e) => setDesignLanguage(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label} ({l.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Voice Design Prompt */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Director de Voz (Describe emoción, edad, energía o personaje)
                </label>
                <input
                  type="text"
                  value={voiceDesignPrompt}
                  onChange={(e) => setVoiceDesignPrompt(e.target.value)}
                  placeholder="Ej. Voz masculina profunda estilo tráiler de cine, pausada y persuasiva..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-800"
                />
              </div>

              {/* Script Textarea + Expressive Tags */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700">
                    Guion a Narrar ({designText.length}/1800)
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {EXPRESSIVE_TAGS.map((et) => (
                      <button
                        key={et.tag}
                        type="button"
                        onClick={() => setDesignText((prev) => `${prev.trim()} ${et.tag} `)}
                        className="px-2 py-1 rounded-md bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-800 text-[10px] font-mono font-bold cursor-pointer"
                      >
                        {et.label}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={designText}
                  onChange={(e) => setDesignText(e.target.value)}
                  placeholder="Escribe aquí lo que quieres que diga tu voz diseñada..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 leading-relaxed"
                />
              </div>

              <button
                type="button"
                disabled={isGeneratingVoice}
                onClick={handleGenerateDesignedVoice}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-indigo-600 via-fuchsia-600 to-cyan-600 hover:brightness-110 disabled:opacity-60 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                {isGeneratingVoice ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sintetizando Voz Neuronal de Estudio...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generar Voz Ultra-Realista (.WAV)</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* TAB 2: MULTI-SPEAKER PODCAST STUDIO */}
          {activeMode === 'podcast' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Estudio de Podcast & Diálogo Multi-Voz IA
                </h2>
                <p className="text-xs text-slate-500">
                  Crea conversaciones reales entre 2 locutores con pausas, risas (&lt;laugh&gt;) y reacciones naturales (|yeah|, |mhm|) en una sola pista de audio.
                </p>
              </div>

              {/* AI Script Writer Row */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <label className="block text-xs font-bold text-slate-700">
                  Tema del Podcast o Anuncio Dialogado (IA escribe los turnos)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={podcastTopic}
                    onChange={(e) => setPodcastTopic(e.target.value)}
                    placeholder="Ej. Debate sobre cómo ganar dinero con videos cortos e IA..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    disabled={isWritingPodcastScript}
                    onClick={handleWritePodcastScript}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    {isWritingPodcastScript ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                    )}
                    <span>Escribir Diálogo IA</span>
                  </button>
                </div>
              </div>

              {/* Speaker A & Speaker B Config */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-2">
                  <div className="text-[11px] font-mono font-bold text-indigo-700 uppercase">Locutor 1</div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={speakerAName}
                      onChange={(e) => setSpeakerAName(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
                    />
                    <select
                      value={speakerAVoice}
                      onChange={(e) => setSpeakerAVoice(e.target.value as VoiceId)}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      {VOICE_OPTIONS.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.id}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-fuchsia-200 bg-fuchsia-50/40 space-y-2">
                  <div className="text-[11px] font-mono font-bold text-fuchsia-700 uppercase">Locutor 2</div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={speakerBName}
                      onChange={(e) => setSpeakerBName(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
                    />
                    <select
                      value={speakerBVoice}
                      onChange={(e) => setSpeakerBVoice(e.target.value as VoiceId)}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      {VOICE_OPTIONS.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.id}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Dialogue Lines */}
              <div className="space-y-2.5">
                {podcastLines.map((line, index) => (
                  <div key={line.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-bold text-slate-400">#{index + 1}</span>
                        <select
                          value={line.speaker}
                          onChange={(e) =>
                            setPodcastLines((prev) =>
                              prev.map((l) => (l.id === line.id ? { ...l, speaker: e.target.value } : l))
                            )
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-extrabold text-slate-800"
                        >
                          <option value={speakerAName}>{speakerAName}</option>
                          <option value={speakerBName}>{speakerBName}</option>
                        </select>
                        <input
                          type="text"
                          value={line.style}
                          onChange={(e) =>
                            setPodcastLines((prev) =>
                              prev.map((l) => (l.id === line.id ? { ...l, style: e.target.value } : l))
                            )
                          }
                          placeholder="Estilo actoral..."
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600 w-44 sm:w-56"
                        />
                      </div>
                      {podcastLines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setPodcastLines((prev) => prev.filter((l) => l.id !== line.id))}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Eliminar turno"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={2}
                      value={line.text}
                      onChange={(e) =>
                        setPodcastLines((prev) =>
                          prev.map((l) => (l.id === line.id ? { ...l, text: e.target.value } : l))
                        )
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
                    />
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    setPodcastLines((prev) => [
                      ...prev,
                      {
                        id: `line-${Date.now()}`,
                        speaker: prev.length % 2 === 0 ? speakerAName : speakerBName,
                        text: '',
                        style: 'Natural, lively conversational host',
                      },
                    ])
                  }
                  className="px-3 py-2 rounded-lg border border-dashed border-slate-300 hover:border-indigo-400 text-xs font-bold text-slate-600 hover:text-indigo-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Turno de Diálogo</span>
                </button>
              </div>

              <button
                type="button"
                disabled={isGeneratingPodcast}
                onClick={handleGeneratePodcastAudio}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 hover:brightness-110 disabled:opacity-60 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                {isGeneratingPodcast ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Produciendo Podcast Multi-Voz...</span>
                  </>
                ) : (
                  <>
                    <Users className="w-4 h-4" />
                    <span>Generar Podcast de 2 Voces (.WAV)</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* TAB 3: AUTO-DUBBING STUDIO */}
          {activeMode === 'dubbing' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Doblaje Automático IA (Audio / Voz → 10 Idiomas)
                </h2>
                <p className="text-xs text-slate-500">
                  Graba con tu micrófono o sube cualquier nota de voz/MP3: la IA transcribe tu voz, adapta la traducción con ritmo de doblaje y la narra en el idioma elegido.
                </p>
              </div>

              <input
                ref={dubFileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.webm"
                onChange={handleDubFileUpload}
                className="hidden"
              />

              {/* Record or Upload Audio Box */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleToggleMicRecord}
                    className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 cursor-pointer transition-all ${
                      isRecordingMic
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    {isRecordingMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-cyan-300" />}
                    <span>{isRecordingMic ? 'Detener Grabación' : 'Grabar Mi Voz en Vivo'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => dubFileInputRef.current?.click()}
                    className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-indigo-600" />
                    <span>Subir Audio (MP3 / WAV)</span>
                  </button>

                  {dubFileName && (
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                      <Check className="w-3.5 h-3.5" />
                      <span>{dubFileName}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setDubAudioBase64('');
                          setDubFileName('');
                        }}
                        className="text-rose-600 underline ml-1 text-[11px]"
                      >
                        Quitar
                      </button>
                    </div>
                  )}
                </div>

                {!dubAudioBase64 && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      O pega texto en tu idioma original para traducir y doblar directo:
                    </label>
                    <textarea
                      rows={3}
                      value={dubSourceText}
                      onChange={(e) => setDubSourceText(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-800"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Idioma Destino del Doblaje</label>
                  <select
                    value={dubTargetLang}
                    onChange={(e) => setDubTargetLang(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label} ({l.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Voz de Doblaje</label>
                  <select
                    value={dubVoice}
                    onChange={(e) => setDubVoice(e.target.value as VoiceId)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                disabled={isDubbing}
                onClick={handleRunAutoDubbing}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:brightness-110 disabled:opacity-60 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                {isDubbing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Transcribiendo, Traduciendo y Doblando...</span>
                  </>
                ) : (
                  <>
                    <Globe className="w-4 h-4" />
                    <span>Traducir y Doblar Audio Ahora</span>
                  </>
                )}
              </button>

              {dubResultInfo && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="text-[10px] font-mono font-bold uppercase text-slate-500">
                      Transcripción Original
                    </div>
                    <p className="text-xs text-slate-800 leading-relaxed">{dubResultInfo.originalTranscript}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                    <div className="text-[10px] font-mono font-bold uppercase text-emerald-700">
                      Guion Doblado ({dubResultInfo.targetLanguageLabel})
                    </div>
                    <p className="text-xs text-slate-900 font-medium leading-relaxed">
                      {dubResultInfo.translatedScript}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PROCEDURAL SFX STUDIO */}
          {activeMode === 'sfx' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Generador de Efectos de Sonido (SFX) & Camas Musicales WAV
                </h2>
                <p className="text-xs text-slate-500">
                  Sintetiza efectos estéreo 44.1 kHz al instante sin derechos de autor para tus transiciones, ganchos virales y escenarios 3D.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SFX_PRESETS.map((sfx) => (
                  <div
                    key={sfx.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 hover:border-indigo-400 transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900">{sfx.name}</span>
                        <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                          {sfx.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">{sfx.desc}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleGenerateSfx(sfx)}
                      className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-cyan-300" />
                      <span>Sintetizar y Escuchar ({sfx.durationSec}s)</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: LIVE SPECTRUM MONITOR, MASTERING RACK & HISTORY */}
        <div className="xl:col-span-5 space-y-5">
          {/* LIVE AUDIO MONITOR & MASTERING RACK */}
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-5 text-white space-y-4 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radio className={`w-4 h-4 ${isPlaying ? 'text-emerald-400 animate-pulse' : 'text-cyan-400'}`} />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
                  Consola de Masterización en Vivo
                </span>
              </div>
              <span className="text-[10px] font-mono text-cyan-300">
                {activeClip ? activeClip.mode : 'Listo para generar'}
              </span>
            </div>

            {/* Live Frequency Spectrum Canvas */}
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 p-2">
              <canvas ref={spectrumCanvasRef} width={420} height={88} className="w-full h-22 block rounded-lg" />
            </div>

            {/* Active Track Bar */}
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-white truncate">
                  {activeClip ? activeClip.title : 'Genera una voz, podcast, doblaje o SFX'}
                </div>
                <div className="text-[11px] font-mono text-slate-400 truncate">
                  {activeClip ? activeClip.voiceInfo : 'Audio WAV 24kHz / 44.1kHz de estudio'}
                </div>
              </div>
              <button
                type="button"
                disabled={!activeClip}
                onClick={togglePlayPause}
                className="w-10 h-10 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 flex items-center justify-center shrink-0 cursor-pointer"
                title={isPlaying ? 'Pausar' : 'Reproducir'}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
            </div>

            {/* Mastering Controls (EQ, Speed, Studio Reverb) */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-slate-300 uppercase">
                <Sliders className="w-3.5 h-3.5 text-fuchsia-400" />
                <span>Efectos de Estudio (EQ Broadcast + Compresor)</span>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { id: 'flat' as const, label: 'Natural' },
                  { id: 'podcast' as const, label: 'Podcast' },
                  { id: 'cinema' as const, label: 'Cine' },
                  { id: 'radio' as const, label: 'Radio FM' },
                ].map((eq) => (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => setEqPreset(eq.id)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                      eqPreset === eq.id
                        ? 'bg-fuchsia-600 border-fuchsia-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {eq.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-300">
                    <span>Velocidad / Ritmo</span>
                    <span className="font-mono font-bold text-cyan-300">{playbackRate.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.35}
                    step={0.05}
                    value={playbackRate}
                    onChange={(e) => setPlaybackRate(Number(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-300">
                    <span>Reverb de Estudio</span>
                    <span className="font-mono font-bold text-fuchsia-300">{Math.round(reverbWet * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.65}
                    step={0.05}
                    value={reverbWet}
                    onChange={(e) => setReverbWet(Number(e.target.value))}
                    className="w-full accent-fuchsia-400"
                  />
                </div>
              </div>
            </div>

            {/* Export / Send to 3D Stage Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={!activeClip || isExportingMaster}
                onClick={handleDownloadMasteredWav}
                className="py-2.5 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isExportingMaster ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>Descargar .WAV Master</span>
              </button>

              <button
                type="button"
                disabled={!activeClip}
                onClick={() => {
                  if (!activeClip) return;
                  onSendAudioTo3DStage({
                    title: activeClip.title,
                    url: activeClip.url,
                    sourceLabel: activeClip.mode,
                  });
                }}
                className="py-2.5 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Box className="w-4 h-4 text-cyan-200" />
                <span>Enviar al Escenario 3D</span>
              </button>
            </div>
          </div>

          {/* SESSION AUDIO LIBRARY */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                Pistas Generadas en Esta Sesión ({historyClips.length})
              </h3>
              <span className="text-[11px] text-slate-500">Clic para cargar en consola</span>
            </div>

            {historyClips.length === 0 ? (
              <div className="p-5 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-500">
                Aquí aparecerán tus voces diseñadas, podcasts, doblajes y efectos SFX listos para descargar o usar en tus videos 3D.
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {historyClips.map((clip) => {
                  const isCurrent = activeClip?.id === clip.id;
                  return (
                    <div
                      key={clip.id}
                      onClick={() => {
                        setActiveClip(clip);
                        if (audioElemRef.current) {
                          ensureAudioMasteringChain();
                          audioElemRef.current.src = clip.url;
                          audioElemRef.current.play().catch(() => {});
                        }
                      }}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                        isCurrent
                          ? 'bg-indigo-50 border-indigo-400'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{clip.title}</div>
                        <div className="text-[10px] font-mono text-slate-500">
                          {clip.mode} · {clip.createdAt}
                        </div>
                      </div>
                      <a
                        href={clip.url}
                        download={`${clip.title.replace(/[^a-z0-9-_]+/gi, '_').toLowerCase()}.wav`}
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700"
                        title="Descargar WAV"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* DIRECT COMPARISON: VOICELAB ULTRA VS ELEVENLABS */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Por Qué VoiceLab Ultra AI Supera a ElevenLabs por Separado
            </h3>
            <p className="text-xs text-slate-500">
              Ahorra pagos mensuales múltiples reuniendo diseño de voz, podcasts, doblaje, SFX y video 3D en un solo estudio.
            </p>
          </div>
          <span className="text-xs font-mono font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg">
            Incluido en Tu Negocio · $0 Extra
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-mono uppercase text-[11px]">
                <th className="py-2.5 pr-4">Herramienta de Audio IA</th>
                <th className="py-2.5 px-4 text-indigo-700 font-extrabold">Tu App · VoiceLab Ultra AI</th>
                <th className="py-2.5 pl-4">ElevenLabs Creator / Pro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="py-2.5 pr-4 font-bold text-slate-900">Diseño de Voz + Etiquetas (&lt;laugh&gt;, &lt;breath&gt;)</td>
                <td className="py-2.5 px-4 font-bold text-emerald-700">Incluido (Gemini 3.8 Flash TTS)</td>
                <td className="py-2.5 pl-4">Límite estricto por créditos mensuales</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-bold text-slate-900">Podcasts Multi-Voz con Reacciones (|yeah|, |mhm|)</td>
                <td className="py-2.5 px-4 font-bold text-emerald-700">Guionista IA + 2 Voces en 1 Clic</td>
                <td className="py-2.5 pl-4">Requiere Projects / Plan Creator ($22-$99/mes)</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-bold text-slate-900">Doblaje Automático (Micrófono o MP3 → 10 Idiomas)</td>
                <td className="py-2.5 px-4 font-bold text-emerald-700">Incluido (Transcribe + Traduce + Dobla)</td>
                <td className="py-2.5 pl-4">Consumo alto de minutos en Dubbing Studio</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-bold text-slate-900">Efectos SFX + Masterización EQ/Reverb + Video 3D</td>
                <td className="py-2.5 px-4 font-bold text-emerald-700">Todo Integrado + Avatares + PayPal/Whop</td>
                <td className="py-2.5 pl-4">Solo audio (sin editor 3D, avatares ni pagos)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
