import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  Play,
  Pause,
  Download,
  Upload,
  Volume2,
  Loader2,
  Check,
  Film,
  Mic,
  UserCheck,
  AlertCircle,
  Layers,
  Repeat,
} from 'lucide-react';

import sofiaAvatarImg from '../assets/images/avatar_sofia_exec_1798357227731.jpg';
import mateoAvatarImg from '../assets/images/avatar_mateo_creator_1798357228669.jpg';
import valeriaAvatarImg from '../assets/images/avatar_valeria_anchor_1798357228933.jpg';
import diegoAvatarImg from '../assets/images/avatar_diego_mentor_1798357230208.jpg';

export interface StudioAvatarPreset {
  id: string;
  name: string;
  role: string;
  defaultVoice: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
  defaultStyle: string;
  imageUrl: string;
  accentColor: string;
}

const BUILTIN_AVATARS: StudioAvatarPreset[] = [
  {
    id: 'sofia',
    name: 'Sofía Mendoza',
    role: 'Ejecutiva de Ventas & SaaS',
    defaultVoice: 'Kore',
    defaultStyle: 'Warm, persuasive, clear commercial presenter',
    imageUrl: sofiaAvatarImg,
    accentColor: '#06b6d4',
  },
  {
    id: 'mateo',
    name: 'Mateo Rivera',
    role: 'Creador Viral & Podcast Tech',
    defaultVoice: 'Puck',
    defaultStyle: 'Energetic, friendly viral content creator',
    imageUrl: mateoAvatarImg,
    accentColor: '#d946ef',
  },
  {
    id: 'valeria',
    name: 'Valeria Cruz',
    role: 'Presentadora Noticias & Marca',
    defaultVoice: 'Zephyr',
    defaultStyle: 'Crisp, authoritative broadcast news anchor',
    imageUrl: valeriaAvatarImg,
    accentColor: '#10b981',
  },
  {
    id: 'diego',
    name: 'Diego Morales',
    role: 'Mentor de Negocios VIP',
    defaultVoice: 'Charon',
    defaultStyle: 'Deep, confident executive business mentor',
    imageUrl: diegoAvatarImg,
    accentColor: '#f59e0b',
  },
];

type CaptionStyleId = 'hormozi' | 'neon' | 'cinema' | 'minimal';

const CAPTION_STYLES: Array<{ id: CaptionStyleId; label: string; desc: string }> = [
  { id: 'hormozi', label: 'Viral Amarillo', desc: 'Estilo TikTok / OpusClip alto impacto' },
  { id: 'neon', label: 'Neón Creador', desc: 'Cian y fucsia para Reels modernos' },
  { id: 'cinema', label: 'Broadcast TV', desc: 'Pleca profesional de noticias/ventas' },
  { id: 'minimal', label: 'Editorial Limpio', desc: 'Subtítulo blanco limpio y elegante' },
];

const VOICE_OPTIONS: Array<{ id: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr'; label: string }> = [
  { id: 'Kore', label: 'Kore · Femenina Clara' },
  { id: 'Zephyr', label: 'Zephyr · Femenina Broadcast' },
  { id: 'Puck', label: 'Puck · Masculina Dinámica' },
  { id: 'Charon', label: 'Charon · Masculina Ejecutiva' },
  { id: 'Fenrir', label: 'Fenrir · Masculina Profunda' },
];

const QUICK_AVATAR_TOPICS = [
  'Presenta mi app de videos 3D con IA y ofrece 62,500 tokens gratis en whop.com/@saulmente',
  'Explica cómo activar la membresía mensual automática de $24.99/mes para crear contenido viral diario',
  'Lanzamiento de producto digital: cómo ahorrar 10 horas a la semana usando avatares y transcripción IA',
  'Invitación VIP a emprendedores para monetizar videos cortos en TikTok, Reels y YouTube Shorts',
];

export interface SavedAvatarVideoPayload {
  title: string;
  script: string;
  avatarName: string;
  avatarImageUrl: string;
  aspectRatio: '9:16' | '16:9';
  videoBlobUrl?: string;
}

interface AvatarStudioProProps {
  onSaveAvatarToLibrary: (payload: SavedAvatarVideoPayload) => Promise<void>;
  onOpenAutopilotPlans: () => void;
}

export const AvatarStudioPro: React.FC<AvatarStudioProProps> = ({
  onSaveAvatarToLibrary,
  onOpenAutopilotPlans,
}) => {
  const [selectedAvatarId, setSelectedAvatarId] = useState<string>('sofia');
  const [customAvatarUrl, setCustomAvatarUrl] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9'>('9:16');
  const [framingMode, setFramingMode] = useState<'full' | 'pip'>('full');
  const [captionStyle, setCaptionStyle] = useState<CaptionStyleId>('hormozi');

  const [voice, setVoice] = useState<'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr'>('Kore');
  const [language, setLanguage] = useState<string>('es-US');
  const [topicInput, setTopicInput] = useState<string>(QUICK_AVATAR_TOPICS[0]);
  const [videoTitle, setVideoTitle] = useState<string>('Presentación Comercial Avatar IA');
  const [spokenScript, setSpokenScript] = useState<string>(
    '¿Sabías que ahora puedes crear videos profesionales con avatares hablantes, escenarios 3D y subtítulos virales en menos de un minuto? Regístrate gratis hoy en whop.com/@saulmente y recibe sesenta y dos mil quinientos tokens de bienvenida.'
  );

  const [isWritingScript, setIsWritingScript] = useState(false);
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const avatarImgElRef = useRef<HTMLImageElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const mediaDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  const activeAvatar = useMemo(() => {
    if (selectedAvatarId === 'custom' && customAvatarUrl) {
      return {
        id: 'custom',
        name: 'Tu Avatar Personalizado',
        role: 'Portavoz Propio',
        defaultVoice: voice,
        defaultStyle: 'Natural, confident personal brand presenter',
        imageUrl: customAvatarUrl,
        accentColor: '#06b6d4',
      };
    }
    return BUILTIN_AVATARS.find((a) => a.id === selectedAvatarId) || BUILTIN_AVATARS[0];
  }, [selectedAvatarId, customAvatarUrl, voice]);

  // Preload active avatar image onto HTMLImageElement for high-FPS Canvas rendering
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = activeAvatar.imageUrl;
    img.onload = () => {
      avatarImgElRef.current = img;
    };
  }, [activeAvatar.imageUrl]);

  // Split spoken script into synchronized caption chunks (3-4 words per beat like CapCut / OpusClip)
  const captionChunks = useMemo(() => {
    const words = spokenScript
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .filter(Boolean);
    if (words.length === 0) return ['Escribe un guion para tu Avatar IA'];
    const chunks: string[] = [];
    for (let i = 0; i < words.length; i += 4) {
      chunks.push(words.slice(i, i + 4).join(' '));
    }
    return chunks;
  }, [spokenScript]);

  // Connect Web Audio API AnalyserNode to <audio> element for real-time lip-sync / voice-reactive animation
  const ensureAudioAnalyser = () => {
    const audioEl = audioElRef.current;
    if (!audioEl) return null;
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      const source = ctx.createMediaElementSource(audioEl);
      const dest = ctx.createMediaStreamDestination();
      source.connect(analyser);
      analyser.connect(ctx.destination);
      source.connect(dest);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      sourceNodeRef.current = source;
      mediaDestRef.current = dest;
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return analyserRef.current;
  };

  // High-FPS Animated Talking Avatar & Kinetic Subtitles Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const freqData = new Uint8Array(64);
    const startTs = performance.now();

    const draw = (now: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const tSec = (now - startTs) / 1000;

      // Measure real voice energy from AnalyserNode when playing
      let speechLevel = 0;
      const audioEl = audioElRef.current;
      const analyser = analyserRef.current;
      const isActuallySpeaking = Boolean(isPlaying && audioEl && !audioEl.paused && !audioEl.ended);

      if (isActuallySpeaking && analyser) {
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 2; i < 24; i++) sum += freqData[i];
        speechLevel = Math.min(1, sum / (22 * 165));
      } else if (isPlaying) {
        speechLevel = 0.25 + 0.25 * Math.abs(Math.sin(tSec * 9.5));
      }

      // Compute current subtitle chunk index from real audio progress
      let progress = 0;
      if (audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        progress = Math.min(0.999, Math.max(0, audioEl.currentTime / audioEl.duration));
      } else if (isPlaying) {
        progress = (tSec % 12) / 12;
      }
      const chunkIdx = Math.min(captionChunks.length - 1, Math.floor(progress * captionChunks.length));
      const activeCaption = captionChunks[chunkIdx] || '';

      // 1. Studio Backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, '#090d16');
      bgGrad.addColorStop(0.55, '#131c31');
      bgGrad.addColorStop(1, '#090d16');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural grid lines when in PIP mode
      if (framingMode === 'pip') {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
        ctx.lineWidth = 1;
        for (let x = 0; x < w; x += 48) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 0; y < h; y += 48) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      }

      // 2. Render Studio Presenter Avatar with Voice-Reactive Breathing & Subtle Head-Nod Motion
      const img = avatarImgElRef.current;
      const breathZoom = 1.03 + Math.sin(tSec * 1.9) * 0.012 + speechLevel * 0.025;
      const headOffsetY = Math.sin(tSec * 2.6) * 2.5 - speechLevel * 4.5;
      const headOffsetX = Math.cos(tSec * 1.3) * 2.0;

      if (img && img.complete && img.naturalWidth > 0) {
        if (framingMode === 'full') {
          const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * breathZoom;
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          const dx = (w - dw) / 2 + headOffsetX;
          const dy = (h - dh) / 2 + headOffsetY;
          ctx.save();
          ctx.drawImage(img, dx, dy, dw, dh);
          ctx.restore();

          // Soft lower contrast scrim for legible kinetic captions
          const scrim = ctx.createLinearGradient(0, h * 0.55, 0, h);
          scrim.addColorStop(0, 'rgba(9, 13, 22, 0)');
          scrim.addColorStop(1, 'rgba(9, 13, 22, 0.88)');
          ctx.fillStyle = scrim;
          ctx.fillRect(0, h * 0.55, w, h * 0.45);
        } else {
          // PIP Presenter Studio Mode: Headlines on top + circular animated presenter
          const radius = Math.min(w, h) * 0.25;
          const cx = w / 2;
          const cy = h * 0.44 + headOffsetY * 0.6;

          // Voice-reactive outer glow ring
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, radius + 8 + speechLevel * 14, 0, Math.PI * 2);
          ctx.strokeStyle = activeAvatar.accentColor;
          ctx.globalAlpha = 0.35 + speechLevel * 0.65;
          ctx.lineWidth = 4 + speechLevel * 5;
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.clip();
          const scale = ((radius * 2) / Math.min(img.naturalWidth, img.naturalHeight)) * breathZoom;
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.drawImage(img, cx - dw / 2 + headOffsetX, cy - dh / 2 + headOffsetY, dw, dh);
          ctx.restore();
        }
      }

      // 3. Top Presenter Nameplate & Live Audio Waveform Bars
      ctx.save();
      ctx.fillStyle = 'rgba(9, 13, 22, 0.76)';
      ctx.fillRect(18, 18, Math.min(w - 36, 260), 46);
      ctx.fillStyle = activeAvatar.accentColor;
      ctx.fillRect(18, 18, 4, 46);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(activeAvatar.name, 30, 38);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(activeAvatar.role, 30, 54);

      // Voice waveform indicator on right side
      const barsCount = 12;
      const barBaseX = w - 24 - barsCount * 6;
      for (let b = 0; b < barsCount; b++) {
        const wave = isActuallySpeaking
          ? 0.2 + speechLevel * (0.5 + 0.5 * Math.abs(Math.sin(tSec * 14 + b * 0.9)))
          : 0.14;
        const bh = Math.max(4, wave * 28);
        ctx.fillStyle = activeAvatar.accentColor;
        ctx.fillRect(barBaseX + b * 6, 41 - bh / 2, 3.5, bh);
      }
      ctx.restore();

      // 4. Kinetic Viral Subtitles
      const captionY = h - (aspectRatio === '9:16' ? 115 : 72);
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (captionStyle === 'hormozi') {
        const fontSize = aspectRatio === '9:16' ? 28 : 30;
        ctx.font = `900 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
        const upper = activeCaption.toUpperCase();
        const scalePop = 1 + speechLevel * 0.06;
        ctx.translate(w / 2, captionY);
        ctx.scale(scalePop, scalePop);
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#090d16';
        ctx.strokeText(upper, 0, 0, w - 44);
        ctx.fillStyle = '#facc15';
        ctx.fillText(upper, 0, 0, w - 44);
      } else if (captionStyle === 'neon') {
        const fontSize = aspectRatio === '9:16' ? 26 : 28;
        ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
        const upper = activeCaption.toUpperCase();
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 14 + speechLevel * 12;
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#0f172a';
        ctx.strokeText(upper, w / 2, captionY, w - 44);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(upper, w / 2, captionY, w - 44);
      } else if (captionStyle === 'cinema') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.fillRect(24, captionY - 26, w - 48, 52);
        ctx.fillStyle = activeAvatar.accentColor;
        ctx.fillRect(24, captionY - 26, w - 48, 3);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(activeCaption, w / 2, captionY + 2, w - 72);
      } else {
        ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.strokeText(activeCaption, w / 2, captionY, w - 48);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(activeCaption, w / 2, captionY, w - 48);
      }
      ctx.restore();

      // Subtle CTA footer bar
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('whop.com/@saulmente', w / 2, h - 22);

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [activeAvatar, aspectRatio, framingMode, captionStyle, captionChunks, isPlaying]);

  const handleUploadCustomAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (dataUrl) {
        setCustomAvatarUrl(dataUrl);
        setSelectedAvatarId('custom');
        setStatusMessage('Foto personalizada cargada como tu nuevo Avatar Presentador.');
        setTimeout(() => setStatusMessage(null), 3500);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleWriteViralScriptWithAI = async () => {
    if (isWritingScript) return;
    setIsWritingScript(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/ai/avatar-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topicInput,
          avatarRole: activeAvatar.role,
          tone: 'Persuasivo, directo y viral para TikTok y Reels',
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        throw new Error(data.error || 'No se pudo generar el guion con IA.');
      }
      if (data.spokenScript) setSpokenScript(data.spokenScript);
      if (data.title) setVideoTitle(data.title);
      setStatusMessage('Guion redactado por Gemini Helium. Ahora haz clic en "Generar Voz IA y Hablar".');
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al redactar el guion.');
    } finally {
      setIsWritingScript(false);
    }
  };

  const handleGenerateAvatarVoice = async () => {
    if (isGeneratingVoice || !spokenScript.trim()) return;
    setIsGeneratingVoice(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/ai/avatar-tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: spokenScript.trim(),
          voice,
          language,
          style: activeAvatar.defaultStyle,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success || !data.audioBase64) {
        throw new Error(data.error || 'No se pudo generar la voz neuronal.');
      }
      const nextUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
      setAudioDataUrl(nextUrl);

      setTimeout(() => {
        const audioEl = audioElRef.current;
        if (audioEl) {
          ensureAudioAnalyser();
          audioEl.currentTime = 0;
          audioEl
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => {});
        }
      }, 150);

      setStatusMessage(`Voz neuronal (${voice}) generada con Gemini TTS y sincronizada con ${activeAvatar.name}.`);
      setTimeout(() => setStatusMessage(null), 4500);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al generar la voz IA.');
    } finally {
      setIsGeneratingVoice(false);
    }
  };

  const handleTogglePlayAvatar = () => {
    const audioEl = audioElRef.current;
    if (!audioDataUrl || !audioEl) {
      handleGenerateAvatarVoice();
      return;
    }
    if (audioEl.paused || audioEl.ended) {
      ensureAudioAnalyser();
      if (audioEl.ended) audioEl.currentTime = 0;
      audioEl
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else {
      audioEl.pause();
      setIsPlaying(false);
    }
  };

  const handleExportTalkingAvatarVideo = async () => {
    const canvas = canvasRef.current;
    const audioEl = audioElRef.current;
    if (!canvas) return;
    if (!audioDataUrl || !audioEl) {
      setErrorMsg('Primero haz clic en "Generar Voz IA y Hablar" para incluir la voz real en tu video.');
      return;
    }

    setIsExportingVideo(true);
    setErrorMsg(null);
    try {
      ensureAudioAnalyser();
      const canvasStream = canvas.captureStream(30);
      const tracks = [...canvasStream.getVideoTracks()];
      if (mediaDestRef.current) {
        tracks.push(...mediaDestRef.current.stream.getAudioTracks());
      }
      const combinedStream = new MediaStream(tracks);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : 'video/mp4';

      const recorder = new MediaRecorder(combinedStream, { mimeType });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const recordPromise = new Promise<string>((resolve) => {
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: mimeType });
          const url = URL.createObjectURL(blob);
          const safeName = (videoTitle || 'avatar-ia').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${safeName}_avatar_ia.mp4`;
          a.click();
          resolve(url);
        };
      });

      audioEl.currentTime = 0;
      await audioEl.play();
      setIsPlaying(true);
      recorder.start(200);

      const durMs = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration * 1000 + 350 : 8000;
      await new Promise((r) => setTimeout(r, Math.min(45000, durMs)));
      if (recorder.state === 'recording') {
        recorder.stop();
      }
      audioEl.pause();
      setIsPlaying(false);

      const exportedUrl = await recordPromise;
      await onSaveAvatarToLibrary({
        title: videoTitle || `Avatar IA · ${activeAvatar.name}`,
        script: spokenScript,
        avatarName: activeAvatar.name,
        avatarImageUrl: activeAvatar.imageUrl,
        aspectRatio,
        videoBlobUrl: exportedUrl,
      });

      setStatusMessage('Video del Avatar IA con voz real descargado y guardado en tu biblioteca.');
      setTimeout(() => setStatusMessage(null), 5000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo exportar el video del avatar.');
    } finally {
      setIsExportingVideo(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Hidden audio element driving real neural TTS playback & analyser */}
      <audio
        ref={audioElRef}
        src={audioDataUrl || undefined}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        className="hidden"
      />

      {/* Header */}
      <div className="bg-slate-950 text-white border border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-cyan-300 font-medium">
            <span>Estudio de Avatares Presentadores IA</span>
            <span aria-hidden="true">·</span>
            <span>Voz Neuronal Gemini TTS + Subtítulos Cinéticos</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">
            Avatares Hablantes y Voz Real en 1 Clic
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Elige un presentador de estudio (o sube tu propia foto), genera el guion y la voz humana real con IA, y exporta videos listos para TikTok, Reels o páginas de venta sin grabarte frente a la cámara.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAutopilotPlans}
            className="px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Repeat className="w-3.5 h-3.5" />
            <span>Activar Planes Mensuales</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols): Avatar Picker, Script Writer, Voice & Subtitle Controls */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Avatar Selection Grid */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">1. Elige tu Avatar Presentador IA</h3>
                <p className="text-xs text-slate-500">
                  Retratos de estudio listos para presentar tu negocio o sube tu propia foto.
                </p>
              </div>
              <label className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                <span>Subir Mi Foto</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadCustomAvatar}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {BUILTIN_AVATARS.map((av) => {
                const isSelected = selectedAvatarId === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => {
                      setSelectedAvatarId(av.id);
                      setVoice(av.defaultVoice);
                    }}
                    className={`rounded-xl overflow-hidden border text-left transition-all cursor-pointer flex flex-col ${
                      isSelected
                        ? 'border-slate-900 ring-2 ring-cyan-500 bg-slate-950 text-white'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400'
                    }`}
                  >
                    <div className="aspect-square w-full overflow-hidden bg-slate-900">
                      <img
                        src={av.imageUrl}
                        alt={av.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-2.5">
                      <div className="text-xs font-bold truncate">{av.name}</div>
                      <div
                        className={`text-[11px] truncate ${
                          isSelected ? 'text-cyan-300' : 'text-slate-500'
                        }`}
                      >
                        {av.role}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {customAvatarUrl && (
              <button
                type="button"
                onClick={() => setSelectedAvatarId('custom')}
                className={`w-full p-2.5 rounded-xl border flex items-center gap-3 text-left cursor-pointer ${
                  selectedAvatarId === 'custom'
                    ? 'border-cyan-500 bg-slate-950 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                <img
                  src={customAvatarUrl}
                  alt="Tu Avatar Personalizado"
                  className="w-10 h-10 rounded-lg object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold">Tu Avatar Personalizado</div>
                  <div className="text-[11px] opacity-75">Foto propia activa para locución IA</div>
                </div>
                <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              </button>
            )}
          </div>

          {/* 2. AI Script & Voice Settings */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">2. Guion y Voz Neuronal IA</h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_AVATAR_TOPICS.slice(0, 2).map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setTopicInput(q)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    Idea #{idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder="Tema para que la IA escriba el guion del presentador..."
                className="flex-1 bg-slate-50 border border-slate-200 focus:border-slate-900 rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none"
              />
              <button
                type="button"
                disabled={isWritingScript}
                onClick={handleWriteViralScriptWithAI}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {isWritingScript ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Escribiendo...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Redactar Guion IA</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-700">
                  Texto exacto que dirá {activeAvatar.name}
                </label>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {spokenScript.length}/1000
                </span>
              </div>
              <textarea
                rows={4}
                maxLength={1000}
                value={spokenScript}
                onChange={(e) => setSpokenScript(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:border-slate-900 rounded-xl p-3 text-xs text-slate-900 leading-relaxed outline-none resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Voz Neuronal</label>
                <select
                  value={voice}
                  onChange={(e) => setVoice(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 outline-none"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Idioma / Acento</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 outline-none"
                >
                  <option value="es-US">Español Latino (es-US)</option>
                  <option value="es-ES">Español España (es-ES)</option>
                  <option value="en-US">Inglés USA (en-US)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Título del Video</label>
                <input
                  type="text"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 outline-none"
                />
              </div>
            </div>

            {/* Subtitle Style + Format + Framing Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 block">
                  Estilo de Subtítulos Cinéticos
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {CAPTION_STYLES.map((cs) => (
                    <button
                      key={cs.id}
                      type="button"
                      onClick={() => setCaptionStyle(cs.id)}
                      className={`px-2.5 py-2 rounded-lg border text-left text-xs font-semibold transition-colors cursor-pointer ${
                        captionStyle === cs.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {cs.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 block">
                  Formato y Encuadre
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAspectRatio('9:16')}
                    className={`py-2 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      aspectRatio === '9:16'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    9:16 TikTok / Reels
                  </button>
                  <button
                    type="button"
                    onClick={() => setAspectRatio('16:9')}
                    className={`py-2 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      aspectRatio === '16:9'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    16:9 YouTube / Web
                  </button>
                  <button
                    type="button"
                    onClick={() => setFramingMode('full')}
                    className={`py-2 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      framingMode === 'full'
                        ? 'bg-cyan-600 text-white border-cyan-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Pantalla Completa
                  </button>
                  <button
                    type="button"
                    onClick={() => setFramingMode('pip')}
                    className={`py-2 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      framingMode === 'pip'
                        ? 'bg-cyan-600 text-white border-cyan-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Círculo Presentador
                  </button>
                </div>
              </div>
            </div>

            {statusMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{statusMessage}</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="button"
              disabled={isGeneratingVoice}
              onClick={handleGenerateAvatarVoice}
              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 hover:from-fuchsia-500 hover:to-cyan-400 disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              {isGeneratingVoice ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generando Voz Neuronal con Gemini TTS...</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" />
                  <span>Generar Voz IA y Hacer Hablar a {activeAvatar.name}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols): Live Talking Avatar Monitor & Direct Exports */}
        <div className="lg:col-span-5 bg-slate-950 text-white border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-cyan-300 flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5" />
              <span>Monitor del Presentador IA</span>
            </span>
            <span className="font-mono text-slate-400">{aspectRatio}</span>
          </div>

          <div
            className={`mx-auto rounded-xl overflow-hidden border border-slate-800 bg-black ${
              aspectRatio === '9:16' ? 'max-w-[290px] aspect-[9/16]' : 'w-full aspect-video'
            }`}
          >
            <canvas
              ref={canvasRef}
              width={aspectRatio === '9:16' ? 405 : 720}
              height={aspectRatio === '9:16' ? 720 : 405}
              className="w-full h-full object-cover block"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleTogglePlayAvatar}
              className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pausar Voz' : 'Reproducir Avatar'}</span>
            </button>

            <button
              type="button"
              disabled={!audioDataUrl}
              onClick={() => {
                if (!audioDataUrl) return;
                const a = document.createElement('a');
                a.href = audioDataUrl;
                a.download = `${(videoTitle || 'voz-avatar').replace(/[^a-zA-Z0-9_-]/g, '_')}.wav`;
                a.click();
              }}
              className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>Descargar Voz .WAV</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isExportingVideo || !audioDataUrl}
            onClick={handleExportTalkingAvatarVideo}
            className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
          >
            {isExportingVideo ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Grabando Video con Voz Real...</span>
              </>
            ) : (
              <>
                <Film className="w-4 h-4" />
                <span>Exportar Video Hablante (.MP4) y Guardar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              onSaveAvatarToLibrary({
                title: videoTitle || `Avatar IA · ${activeAvatar.name}`,
                script: spokenScript,
                avatarName: activeAvatar.name,
                avatarImageUrl: activeAvatar.imageUrl,
                aspectRatio,
              })
            }
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Enviar Avatar a Mi Biblioteca y Multi-Escenas</span>
          </button>
        </div>
      </div>

      {/* Competitor Comparison Matrix (Why This App Outperforms Separate SaaS Subscriptions) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Comparativa Directa vs. Plataformas Competidoras (2026)
            </h3>
            <p className="text-xs text-slate-600">
              Tu app reúne en una sola suscripción lo que otros creadores pagan por separado en 4 plataformas distintas.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAutopilotPlans}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            Ver Planes Mensuales Automáticos
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-3 pr-4 font-semibold">Capacidad / Herramienta</th>
                <th className="py-3 px-4 font-bold text-slate-950 bg-cyan-50/70 rounded-t-lg">
                  Tu App (Todo-en-Uno)
                </th>
                <th className="py-3 px-4 font-semibold">HeyGen / Synthesia</th>
                <th className="py-3 px-4 font-semibold">Runway / CapCut Pro</th>
                <th className="py-3 pl-4 font-semibold">OpusClip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-800">Avatares Presentadores + Voz Neuronal IA</td>
                <td className="py-3 px-4 font-bold text-emerald-700 bg-cyan-50/40">Incluido (4 Estudio + Foto Propia)</td>
                <td className="py-3 px-4 text-slate-600">Incluido ($29+/mes)</td>
                <td className="py-3 px-4 text-slate-400">Limitado / Extra</td>
                <td className="py-3 pl-4 text-slate-400">No incluido</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-800">Estudio 3D Interactivo + Transcripción a 3D</td>
                <td className="py-3 px-4 font-bold text-emerald-700 bg-cyan-50/40">Incluido (5 Escenarios 3D)</td>
                <td className="py-3 px-4 text-slate-400">No incluido</td>
                <td className="py-3 px-4 text-slate-400">No incluido</td>
                <td className="py-3 pl-4 text-slate-400">No incluido</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-800">Multi-Escenas + Slider de Transición (0.1s–3.0s)</td>
                <td className="py-3 px-4 font-bold text-emerald-700 bg-cyan-50/40">Incluido + Exportación .MP4</td>
                <td className="py-3 px-4 text-slate-600">Básico</td>
                <td className="py-3 px-4 text-slate-600">Incluido ($15–$35/mes)</td>
                <td className="py-3 pl-4 text-slate-400">Solo cortes</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-800">Subtítulos Cinéticos Virales + Guiones 7 Días</td>
                <td className="py-3 px-4 font-bold text-emerald-700 bg-cyan-50/40">Incluido (Gemini Helium)</td>
                <td className="py-3 px-4 text-slate-400">Manual</td>
                <td className="py-3 px-4 text-slate-600">Solo subtítulos</td>
                <td className="py-3 pl-4 text-slate-600">Incluido ($19+/mes)</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-800">Monetización Directa (PayPal Mensual + Whop)</td>
                <td className="py-3 px-4 font-bold text-emerald-700 bg-cyan-50/40">Integrada 100% Automática</td>
                <td className="py-3 px-4 text-slate-400">No incluido</td>
                <td className="py-3 px-4 text-slate-400">No incluido</td>
                <td className="py-3 pl-4 text-slate-400">No incluido</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-bold text-slate-900">Costo Mensual Estimado</td>
                <td className="py-3 px-4 font-mono font-extrabold text-slate-950 bg-cyan-50/70 tabular-nums">
                  $9.99 – $49.99 / mes
                </td>
                <td className="py-3 px-4 font-mono text-slate-600 tabular-nums">$29 – $89 / mes</td>
                <td className="py-3 px-4 font-mono text-slate-600 tabular-nums">$15 – $76 / mes</td>
                <td className="py-3 pl-4 font-mono text-slate-600 tabular-nums">$19 – $49 / mes</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
