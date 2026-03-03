"use client";

import Link from "next/link";
import { useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import type { FaceInfo, FaceCameraHandle } from "@/components/FaceCamera";
import { findBestMatch, AUTH_THRESHOLD } from "@/lib/faceUtils";
import { supabase } from "@/lib/supabase";
import type { FaceRegistration } from "@/lib/supabase";

const FaceCamera = dynamic(() => import("@/components/FaceCamera"), { ssr: false });

type VerifyState = "ready" | "scanning" | "matching" | "success" | "failed";

interface VerifyResult {
  matchScore: number;
  distance: number;
  matchedName: string;
  landmarkCount: number;
}

export default function VerifyPage() {
  const cameraRef = useRef<FaceCameraHandle>(null);

  const [state, setState] = useState<VerifyState>("ready");
  const [faceDetected, setFaceDetected] = useState(false);
  const [faceInfo, setFaceInfo] = useState<FaceInfo | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const handleFaceDetected = useCallback((info: FaceInfo) => {
    setFaceDetected(info.detected);
    setFaceInfo(info);
  }, []);

  // ── 인증 실행 ─────────────────────────────────────────────────────────
  const handleVerify = async () => {
    if (!faceDetected || verifying) return;
    setVerifying(true);
    setErrorMsg("");
    setState("matching");

    try {
      // 1. 현재 프레임에서 128D 특징 벡터 추출
      const descriptor = await cameraRef.current?.captureDescriptor();
      if (!descriptor) {
        setErrorMsg("얼굴 특징을 추출하지 못했습니다. 카메라를 정면으로 바라봐 주세요.");
        setState("failed");
        return;
      }

      // 2. Supabase에서 등록된 얼굴 목록 조회
      const { data, error } = await supabase
        .from("face_registrations")
        .select("id, name, descriptor, created_at");

      if (error) throw error;

      const registrations = (data ?? []) as FaceRegistration[];

      if (registrations.length === 0) {
        setErrorMsg("등록된 얼굴이 없습니다. 먼저 얼굴을 등록해주세요.");
        setState("failed");
        return;
      }

      // 3. 유사도 비교 (유클리드 거리 → 일치율)
      const best = findBestMatch(descriptor, registrations);
      if (!best) {
        setErrorMsg("비교 중 오류가 발생했습니다.");
        setState("failed");
        return;
      }

      setResult({
        matchScore: best.matchScore,
        distance: best.distance,
        matchedName: best.name,
        landmarkCount: faceInfo?.landmarkCount ?? 0,
      });

      // 4. 일치율 90% 이상 → 인증 성공
      setState(best.matchScore >= AUTH_THRESHOLD ? "success" : "failed");

    } catch (e) {
      const msg = e instanceof Error ? e.message : "인증 중 오류 발생";
      setErrorMsg(msg);
      setState("failed");
    } finally {
      setVerifying(false);
    }
  };

  const handleRetry = () => {
    setState("scanning");
    setResult(null);
    setErrorMsg("");
  };

  const handleReset = () => {
    setState("ready");
    setResult(null);
    setErrorMsg("");
    setFaceDetected(false);
  };

  return (
    <main className="flex flex-col min-h-screen bg-surface">
      <div className="h-12 safe-area-top" />

      {/* Header */}
      <header className="px-5 py-4 flex items-center gap-3">
        <Link href="/" className="w-9 h-9 rounded-xl bg-surface-elevated border border-border-subtle flex items-center justify-center btn-press">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M15 18L9 12L15 6" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <div>
          <h1 className="text-white font-semibold text-base">얼굴 인증</h1>
          <p className="text-slate-500 text-xs">Face Verification</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-elevated border border-border-subtle">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L4 6V12C4 15.31 7.58 18.86 12 20C16.42 18.86 20 15.31 20 12V6L12 2Z" fill="#10b981" />
          </svg>
          <span className="text-accent-green text-xs font-medium">Secure</span>
        </div>
      </header>

      <div className="flex-1 px-5 pt-4 pb-8 flex flex-col">

        {/* ── READY ── */}
        {state === "ready" && (
          <div className="flex flex-col flex-1 animate-fade-in">
            <div className="relative mx-auto w-full max-w-xs aspect-[4/3] mb-6 rounded-3xl bg-surface-card border border-border-subtle overflow-hidden flex items-center justify-center">
              <div className="text-center">
                <div className="w-20 h-20 rounded-full bg-surface-elevated border border-border flex items-center justify-center mx-auto mb-3">
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
                    <path d="M23 19C23 19.53 22.79 20.04 22.41 20.41C22.04 20.79 21.53 21 21 21H3C2.47 21 1.96 20.79 1.59 20.41C1.21 20.04 1 19.53 1 19V8C1 7.47 1.21 6.96 1.59 6.59C1.96 6.21 2.47 6 3 6H7L9 3H15L17 6H21C21.53 6 22.04 6.21 22.41 6.59C22.79 6.96 23 7.47 23 8V19Z"
                      stroke="#475569" strokeWidth="1.8" />
                    <circle cx="12" cy="13" r="4" stroke="#475569" strokeWidth="1.8" />
                  </svg>
                </div>
                <p className="text-slate-500 text-sm">카메라 준비 중</p>
              </div>
              {["top-3 left-3 border-t-2 border-l-2 rounded-tl-2xl",
                "top-3 right-3 border-t-2 border-r-2 rounded-tr-2xl",
                "bottom-3 left-3 border-b-2 border-l-2 rounded-bl-2xl",
                "bottom-3 right-3 border-b-2 border-r-2 rounded-br-2xl",
              ].map((cls) => (
                <div key={cls} className={`absolute w-6 h-6 border-slate-600 ${cls}`} />
              ))}
            </div>
            <div className="text-center mb-6">
              <p className="text-white font-semibold text-base mb-1">얼굴 인증 준비</p>
              <p className="text-slate-400 text-sm">카메라를 정면으로 바라보고<br />인증 시작 버튼을 눌러주세요</p>
            </div>
            <div className="flex gap-3 mb-8">
              {[{ icon: "💡", label: "밝은 환경" }, { icon: "👤", label: "정면 응시" }, { icon: "📏", label: "적절한 거리" }].map((tip) => (
                <div key={tip.label} className="flex-1 flex flex-col items-center gap-1.5 p-3 rounded-xl bg-surface-card border border-border-subtle">
                  <span className="text-lg">{tip.icon}</span>
                  <span className="text-slate-400 text-xs text-center">{tip.label}</span>
                </div>
              ))}
            </div>
            <button onClick={() => setState("scanning")} className="w-full py-4 rounded-2xl bg-green-gradient text-white font-semibold text-base shadow-glow-green btn-press mt-auto">
              인증 시작
            </button>
          </div>
        )}

        {/* ── SCANNING ── */}
        {state === "scanning" && (
          <div className="flex flex-col flex-1 animate-fade-in">
            <FaceCamera
              ref={cameraRef}
              onFaceDetected={handleFaceDetected}
              active={state === "scanning"}
            />

            {/* Landmark detail strip */}
            {faceDetected && faceInfo && (
              <div className="mt-3 flex items-center gap-3 px-3 py-2 rounded-xl bg-surface-card border border-border-subtle">
                {[
                  { dot: "bg-accent-blue", label: "특징점", value: `${faceInfo.landmarkCount}pt` },
                  { dot: "bg-accent-green", label: "감지율", value: `${Math.round(faceInfo.confidence * 100)}%` },
                  { dot: "bg-purple-400", label: "벡터", value: "128D" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-1.5 flex-1 justify-center">
                    <div className={`w-1.5 h-1.5 rounded-full ${item.dot}`} />
                    <span className="text-slate-400 text-xs">{item.label}</span>
                    <span className="text-white text-xs font-semibold">{item.value}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Status */}
            <div className={`mt-3 flex items-center justify-center gap-2 py-2 px-4 rounded-xl border ${
              faceDetected ? "bg-accent-green/10 border-accent-green/20" : "bg-surface-card border-border-subtle"
            }`}>
              <div className={`w-2 h-2 rounded-full ${faceDetected ? "bg-accent-green" : "bg-slate-600 animate-pulse"}`} />
              <p className={`text-sm font-medium ${faceDetected ? "text-accent-green" : "text-slate-400"}`}>
                {faceDetected ? "얼굴 감지됨 — 인증 가능" : "얼굴을 화면에 맞춰주세요"}
              </p>
            </div>

            {/* Verify button */}
            <button
              onClick={handleVerify}
              disabled={!faceDetected || verifying}
              className={`w-full py-4 rounded-2xl font-semibold text-base transition-all duration-200 btn-press mt-4 ${
                faceDetected && !verifying
                  ? "bg-green-gradient text-white shadow-glow-green"
                  : "bg-surface-elevated text-slate-600 cursor-not-allowed"
              }`}
            >
              {verifying ? "분석 중..." : faceDetected ? "인증 확인" : "얼굴 감지 대기 중..."}
            </button>
          </div>
        )}

        {/* ── MATCHING (loading) ── */}
        {state === "matching" && (
          <div className="flex flex-col flex-1 items-center justify-center animate-fade-in">
            <div className="relative mb-6">
              <div className="w-28 h-28 rounded-full border-2 border-border-subtle flex items-center justify-center">
                <div className="w-24 h-24 rounded-full border-4 border-accent-blue border-t-transparent animate-spin" />
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
                  <path d="M4 8V5H8M20 8V5H16M4 16V19H8M20 16V19H16" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
            </div>
            <p className="text-white font-semibold text-lg mb-2">얼굴 비교 중...</p>
            <div className="space-y-1 text-center">
              <p className="text-slate-400 text-sm">Supabase에서 등록 데이터 조회 중</p>
              <p className="text-slate-500 text-xs">128차원 특징 벡터 유클리드 거리 계산 중</p>
            </div>
          </div>
        )}

        {/* ── SUCCESS ── */}
        {state === "success" && result && (
          <div className="flex flex-col flex-1 items-center justify-center animate-slide-up">
            <div className="relative mb-6">
              <div className="w-28 h-28 rounded-full bg-green-gradient flex items-center justify-center shadow-glow-green">
                <svg width="52" height="52" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17L4 12" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="absolute -inset-3 rounded-full bg-accent-green opacity-10 blur-2xl animate-pulse-slow" />
            </div>

            <p className="text-white font-bold text-2xl mb-1">인증 성공</p>
            <p className="text-slate-400 text-sm text-center mb-2">
              <span className="text-white font-semibold text-base">{result.matchedName}</span>님으로 인증되었습니다
            </p>

            {/* Match score ring */}
            <div className="relative w-28 h-28 my-4">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" fill="none" stroke="#1a1d27" strokeWidth="8" />
                <circle cx="50" cy="50" r="42" fill="none" stroke="#10b981" strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 42}`}
                  strokeDashoffset={`${2 * Math.PI * 42 * (1 - result.matchScore / 100)}`}
                  style={{ transition: "stroke-dashoffset 1s ease" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-white font-bold text-2xl">{result.matchScore}%</span>
                <span className="text-slate-400 text-xs">일치율</span>
              </div>
            </div>

            <div className="w-full mb-6 p-4 rounded-2xl bg-surface-card border border-border-subtle">
              <div className="space-y-3">
                {[
                  { label: "인증 대상",     value: result.matchedName,          color: "text-white" },
                  { label: "일치율",        value: `${result.matchScore}%`,     color: "text-accent-green" },
                  { label: "유클리드 거리", value: result.distance.toFixed(4),  color: "text-accent-blue-light" },
                  { label: "인증 임계값",   value: `${AUTH_THRESHOLD}% 이상`,   color: "text-slate-400" },
                  { label: "특징점 수",     value: `${result.landmarkCount}pt`, color: "text-slate-300" },
                  { label: "인증 시각",     value: new Date().toLocaleTimeString("ko-KR"), color: "text-slate-300" },
                ].map((r) => (
                  <div key={r.label} className="flex justify-between items-center">
                    <span className="text-slate-500 text-sm">{r.label}</span>
                    <span className={`text-sm font-medium ${r.color}`}>{r.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="w-full space-y-3">
              <Link href="/" className="block">
                <button className="w-full py-4 rounded-2xl bg-green-gradient text-white font-semibold text-base shadow-glow-green btn-press">
                  홈으로 돌아가기
                </button>
              </Link>
              <button onClick={handleRetry} className="w-full py-4 rounded-2xl bg-surface-elevated border border-border-subtle text-slate-300 font-medium text-base btn-press">
                다시 인증
              </button>
            </div>
          </div>
        )}

        {/* ── FAILED ── */}
        {state === "failed" && (
          <div className="flex flex-col flex-1 items-center justify-center animate-slide-up">
            <div className="relative mb-6">
              <div className="w-28 h-28 rounded-full bg-surface-card border-2 border-accent-red flex items-center justify-center"
                style={{ boxShadow: "0 0 24px rgba(239,68,68,0.2)" }}>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                  <path d="M18 6L6 18M6 6L18 18" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              </div>
            </div>

            <p className="text-white font-bold text-2xl mb-2">인증 실패</p>

            {/* Score ring when result exists */}
            {result && (
              <div className="w-full mb-4 flex items-center gap-6 py-4 px-5 rounded-2xl bg-surface-card border border-border-subtle">
                <div className="relative w-20 h-20 flex-shrink-0">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="#1a1d27" strokeWidth="8" />
                    <circle cx="50" cy="50" r="42" fill="none" stroke="#ef4444" strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 42}`}
                      strokeDashoffset={`${2 * Math.PI * 42 * (1 - result.matchScore / 100)}`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-white font-bold text-xl">{result.matchScore}%</span>
                    <span className="text-slate-500 text-xs">일치율</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                    <span className="text-slate-400 text-xs">측정: {result.matchScore}%</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                    <span className="text-slate-400 text-xs">필요: {AUTH_THRESHOLD}%</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                    <span className="text-slate-400 text-xs">거리: {result.distance.toFixed(4)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Error message */}
            {errorMsg && (
              <div className="w-full mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20">
                <p className="text-red-400 text-sm text-center">{errorMsg}</p>
              </div>
            )}

            {!errorMsg && !result && (
              <div className="w-full mb-6 p-4 rounded-2xl bg-surface-card border border-border-subtle">
                <p className="text-slate-500 text-xs mb-3 font-medium uppercase tracking-wider">가능한 원인</p>
                <div className="space-y-2.5">
                  {[
                    "조명 환경이 등록 시와 다릅니다",
                    "얼굴 각도나 표정이 다릅니다",
                    "등록된 사용자와 다른 사람입니다",
                  ].map((r) => (
                    <div key={r} className="flex items-center gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-accent-red flex-shrink-0" />
                      <span className="text-slate-300 text-sm">{r}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="w-full space-y-3">
              <button onClick={handleRetry} className="w-full py-4 rounded-2xl bg-blue-gradient text-white font-semibold text-base shadow-glow-blue btn-press">
                다시 시도
              </button>
              <button onClick={handleReset} className="w-full py-4 rounded-2xl bg-surface-elevated border border-border-subtle text-slate-300 font-medium text-base btn-press">
                처음으로
              </button>
              <Link href="/register" className="block">
                <button className="w-full py-3 rounded-2xl text-slate-500 text-sm btn-press">
                  얼굴 재등록
                </button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
