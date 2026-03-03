"use client";

import {
  forwardRef,
  useImperativeHandle,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";

// ── Public types ────────────────────────────────────────────────────────────

export interface FaceInfo {
  detected: boolean;
  confidence: number;
  landmarkCount: number;
}

/** Ref handle — 부모 컴포넌트에서 captureDescriptor() 호출 */
export interface FaceCameraHandle {
  /** 현재 프레임에서 128차원 얼굴 특징 벡터 추출 (faceRecognitionNet 지연 로드) */
  captureDescriptor: () => Promise<Float32Array | null>;
}

interface FaceCameraProps {
  onFaceDetected?: (info: FaceInfo) => void;
  active?: boolean;
}

type CameraStatus = "loading" | "ready" | "nocam" | "error";

// ── Component ───────────────────────────────────────────────────────────────

const FaceCamera = forwardRef<FaceCameraHandle, FaceCameraProps>(
  function FaceCamera({ onFaceDetected, active = true }, ref) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const animRef = useRef<number>(0);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const faceapiRef = useRef<any>(null);
    const isRunningRef = useRef(false);
    const detectingRef = useRef(false);
    const prevDetectedRef = useRef(false);

    const [status, setStatus] = useState<CameraStatus>("loading");
    const [loadMsg, setLoadMsg] = useState("AI 모델 초기화 중...");
    const [faceInfo, setFaceInfo] = useState<FaceInfo>({
      detected: false,
      confidence: 0,
      landmarkCount: 0,
    });

    // ── Expose captureDescriptor ────────────────────────────────────────────
    useImperativeHandle(ref, () => ({
      captureDescriptor: async (): Promise<Float32Array | null> => {
        const faceapi = faceapiRef.current;
        const video = videoRef.current;
        if (!faceapi || !video || video.readyState < 2 || !video.videoWidth) {
          return null;
        }
        // Lazy-load 얼굴 인식 모델 (~6.4 MB, 최초 1회만)
        if (!faceapi.nets.faceRecognitionNet.isLoaded) {
          await faceapi.nets.faceRecognitionNet.loadFromUri("/models");
        }
        const det = await faceapi
          .detectSingleFace(
            video,
            new faceapi.TinyFaceDetectorOptions({ inputSize: 320 })
          )
          .withFaceLandmarks(true)
          .withFaceDescriptor();
        return det?.descriptor ?? null;
      },
    }));

    // ── 1. Load detection + landmark models ────────────────────────────────
    useEffect(() => {
      let mounted = true;
      (async () => {
        try {
          setLoadMsg("얼굴 감지 모델 로딩 중...");
          const faceapi = await import("face-api.js");
          await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
          setLoadMsg("특징점 모델 로딩 중...");
          await faceapi.nets.faceLandmark68TinyNet.loadFromUri("/models");
          if (mounted) {
            faceapiRef.current = faceapi;
            setStatus("ready");
          }
        } catch (e) {
          console.error("[FaceCamera] model load error:", e);
          if (mounted) setStatus("error");
        }
      })();
      return () => { mounted = false; };
    }, []);

    // ── 2. Camera stream ────────────────────────────────────────────────────
    useEffect(() => {
      if (status !== "ready" || !active) return;
      let mounted = true;
      (async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: "user",
              width: { ideal: 640 },
              height: { ideal: 480 },
            },
          });
          if (!mounted) { stream.getTracks().forEach((t) => t.stop()); return; }
          streamRef.current = stream;
          if (videoRef.current) videoRef.current.srcObject = stream;
        } catch {
          if (mounted) setStatus("nocam");
        }
      })();
      return () => {
        mounted = false;
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };
    }, [status, active]);

    // ── 3. Canvas draw ──────────────────────────────────────────────────────
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const drawDetections = useCallback((ctx: CanvasRenderingContext2D, dets: any[]) => {
      const { width: w, height: h } = ctx.canvas;
      ctx.clearRect(0, 0, w, h);

      for (const det of dets) {
        const { box, score } = det.detection;

        // Bounding box
        ctx.shadowColor = "#3b82f6";
        ctx.shadowBlur = 14;
        ctx.strokeStyle = "rgba(59,130,246,0.9)";
        ctx.lineWidth = 2;
        ctx.strokeRect(box.x, box.y, box.width, box.height);
        ctx.shadowBlur = 0;

        // Corner accents
        const CL = Math.min(22, box.width * 0.14);
        const corners: [number, number, number, number, number, number][] = [
          [box.x,             box.y,              CL,  0,  0,  CL],
          [box.x + box.width, box.y,             -CL,  0,  0,  CL],
          [box.x,             box.y + box.height,  CL, 0,  0, -CL],
          [box.x + box.width, box.y + box.height, -CL, 0,  0, -CL],
        ];
        ctx.strokeStyle = "#60a5fa";
        ctx.lineWidth = 3;
        for (const [x, y, dx1, dy1, dx2, dy2] of corners) {
          ctx.beginPath();
          ctx.moveTo(x + dx1, y + dy1);
          ctx.lineTo(x, y);
          ctx.lineTo(x + dx2, y + dy2);
          ctx.stroke();
        }

        // Landmark groups
        if (det.landmarks) {
          const groups = [
            { pts: det.landmarks.getJawOutline(),   color: "rgba(71,85,105,0.55)",  closed: false },
            { pts: det.landmarks.getLeftEyeBrow(),  color: "rgba(99,102,241,0.9)",  closed: false },
            { pts: det.landmarks.getRightEyeBrow(), color: "rgba(99,102,241,0.9)",  closed: false },
            { pts: det.landmarks.getNose(),         color: "rgba(56,189,248,0.85)", closed: false },
            { pts: det.landmarks.getLeftEye(),      color: "rgba(167,139,250,0.9)", closed: true  },
            { pts: det.landmarks.getRightEye(),     color: "rgba(167,139,250,0.9)", closed: true  },
            { pts: det.landmarks.getMouth(),        color: "rgba(52,211,153,0.9)",  closed: true  },
          ];
          for (const { pts, color, closed } of groups) {
            if (pts.length < 2) continue;
            ctx.strokeStyle = color;
            ctx.fillStyle = color;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
            if (closed) ctx.closePath();
            ctx.stroke();
            for (const p of pts) {
              ctx.beginPath();
              ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // Confidence badge
        const label = `Face  ${Math.round(score * 100)}%`;
        ctx.font = "bold 11px -apple-system, sans-serif";
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = "rgba(15,17,23,0.82)";
        ctx.fillRect(box.x, box.y - 26, tw + 14, 20);
        ctx.fillStyle = score > 0.72 ? "#10b981" : "#3b82f6";
        ctx.fillText(label, box.x + 7, box.y - 11);
      }
    }, []);

    // ── 4. Detection loop ───────────────────────────────────────────────────
    useEffect(() => {
      if (status !== "ready") return;
      const faceapi = faceapiRef.current;
      if (!faceapi) return;

      isRunningRef.current = true;
      detectingRef.current = false;

      const loop = () => {
        if (!isRunningRef.current) return;
        animRef.current = requestAnimationFrame(loop);
        if (detectingRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || video.readyState < 2 || !video.videoWidth) return;

        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (canvas.width !== vw || canvas.height !== vh) {
          canvas.width = vw;
          canvas.height = vh;
        }

        detectingRef.current = true;
        faceapi
          .detectAllFaces(
            video,
            new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 })
          )
          .withFaceLandmarks(true)
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .then((dets: any[]) => {
            const resized = faceapi.resizeResults(dets, { width: vw, height: vh });
            const ctx = canvas.getContext("2d");
            if (ctx) drawDetections(ctx, resized);

            const detected = resized.length > 0;
            const confidence = detected ? resized[0].detection.score : 0;
            const landmarkCount = detected ? resized[0].landmarks.positions.length : 0;
            const info: FaceInfo = { detected, confidence, landmarkCount };

            setFaceInfo(info);
            if (detected !== prevDetectedRef.current) {
              prevDetectedRef.current = detected;
              onFaceDetected?.(info);
            } else if (detected) {
              onFaceDetected?.(info);
            }
          })
          .catch(() => {})
          .finally(() => { detectingRef.current = false; });
      };

      animRef.current = requestAnimationFrame(loop);
      return () => {
        isRunningRef.current = false;
        cancelAnimationFrame(animRef.current);
      };
    }, [status, drawDetections, onFaceDetected]);

    // ── Render: non-camera states ──────────────────────────────────────────
    if (status === "loading") {
      return (
        <div className="w-full aspect-[4/3] rounded-3xl bg-surface-card border border-border-subtle flex flex-col items-center justify-center gap-4">
          <div className="relative w-14 h-14">
            <div className="absolute inset-0 rounded-full border-2 border-surface-elevated" />
            <div className="absolute inset-0 rounded-full border-2 border-accent-blue border-t-transparent animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M4 8V5H8M20 8V5H16M4 16V19H8M20 16V19H16" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
          </div>
          <div className="text-center">
            <p className="text-slate-300 text-sm font-medium">AI 모델 초기화 중</p>
            <p className="text-slate-500 text-xs mt-1">{loadMsg}</p>
          </div>
        </div>
      );
    }

    if (status === "error") {
      return (
        <div className="w-full aspect-[4/3] rounded-3xl bg-surface-card border border-border-subtle flex flex-col items-center justify-center gap-3 px-6">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="#ef4444" strokeWidth="1.5" />
            <path d="M12 8v4M12 16h.01" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <div className="text-center">
            <p className="text-red-400 text-sm font-medium">모델 로딩 실패</p>
            <p className="text-slate-500 text-xs mt-1">/public/models/ 파일을 확인해주세요</p>
          </div>
        </div>
      );
    }

    if (status === "nocam") {
      return (
        <div className="w-full aspect-[4/3] rounded-3xl bg-surface-card border border-border-subtle flex flex-col items-center justify-center gap-3 px-6">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
            <path d="M23 19C23 19.53 22.79 20.04 22.41 20.41C22.04 20.79 21.53 21 21 21H3C2.47 21 1.96 20.79 1.59 20.41C1.21 20.04 1 19.53 1 19V8C1 7.47 1.21 6.96 1.59 6.59C1.96 6.21 2.47 6 3 6H7L9 3H15L17 6H21C21.53 6 22.04 6.21 22.41 6.59C22.79 6.96 23 7.47 23 8V19Z"
              stroke="#475569" strokeWidth="1.8" />
            <line x1="3" y1="3" x2="21" y2="21" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <div className="text-center">
            <p className="text-slate-300 text-sm font-medium">카메라 접근 불가</p>
            <p className="text-slate-500 text-xs mt-1">브라우저에서 카메라 권한을 허용해주세요</p>
          </div>
        </div>
      );
    }

    // ── Render: live camera ────────────────────────────────────────────────
    return (
      <div className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden bg-black">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
          style={{ transform: "scaleX(-1)" }}
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full"
          style={{ transform: "scaleX(-1)", objectFit: "cover" }}
        />

        {/* Guide oval (no face) */}
        {!faceInfo.detected && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div
              className="rounded-full border-2 border-accent-blue animate-pulse-slow"
              style={{ width: "44%", height: "64%", opacity: 0.35 }}
            />
          </div>
        )}

        {/* HUD left: status */}
        <div
          className="absolute top-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-full"
          style={{ background: "rgba(15,17,23,0.78)", backdropFilter: "blur(8px)" }}
        >
          <div className={`w-2 h-2 rounded-full flex-shrink-0 transition-colors duration-300 ${
            faceInfo.detected ? "bg-accent-green" : "bg-red-500 animate-pulse"
          }`} />
          <span className="text-xs font-medium text-white">
            {faceInfo.detected ? `감지됨 · ${faceInfo.landmarkCount}pt` : "스캔 중..."}
          </span>
        </div>

        {/* HUD right: confidence */}
        {faceInfo.detected && (
          <div
            className="absolute top-3 right-3 px-3 py-1.5 rounded-full"
            style={{ background: "rgba(15,17,23,0.78)", backdropFilter: "blur(8px)" }}
          >
            <span className="text-xs font-bold text-accent-green">
              {Math.round(faceInfo.confidence * 100)}%
            </span>
          </div>
        )}
      </div>
    );
  }
);

export default FaceCamera;
