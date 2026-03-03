"use client";

import Link from "next/link";
import { useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import type { FaceInfo, FaceCameraHandle } from "@/components/FaceCamera";
import { averageDescriptors } from "@/lib/faceUtils";
import { supabase } from "@/lib/supabase";

const FaceCamera = dynamic(() => import("@/components/FaceCamera"), { ssr: false });

type Step = "name" | "info" | "capture" | "processing" | "done";

const TOTAL_CAPTURES = 3;
const STEPS: Step[] = ["name", "info", "capture", "processing", "done"];

export default function RegisterPage() {
  const cameraRef = useRef<FaceCameraHandle>(null);

  const [step, setStep] = useState<Step>("name");
  const [userName, setUserName] = useState("");
  const [nameError, setNameError] = useState("");

  const [captureCount, setCaptureCount] = useState(0);
  const [descriptors, setDescriptors] = useState<Float32Array[]>([]);
  const [faceDetected, setFaceDetected] = useState(false);
  const [capturing, setCapturing] = useState(false); // recognition model 로딩 중 표시
  const [captureError, setCaptureError] = useState("");

  const [saveError, setSaveError] = useState("");

  const stepIndex = STEPS.indexOf(step);

  // ── 이름 단계 ────────────────────────────────────────────────────────────
  const handleNameNext = () => {
    const trimmed = userName.trim();
    if (!trimmed) { setNameError("이름을 입력해주세요"); return; }
    if (trimmed.length < 2) { setNameError("2자 이상 입력해주세요"); return; }
    setUserName(trimmed);
    setNameError("");
    setStep("info");
  };

  // ── 카메라 얼굴 감지 콜백 ──────────────────────────────────────────────
  const handleFaceDetected = useCallback((info: FaceInfo) => {
    setFaceDetected(info.detected);
  }, []);

  // ── 촬영 ─────────────────────────────────────────────────────────────────
  const handleCapture = async () => {
    if (!faceDetected || capturing) return;
    setCaptureError("");
    setCapturing(true);

    try {
      const desc = await cameraRef.current?.captureDescriptor();
      if (!desc) {
        setCaptureError("얼굴을 감지하지 못했습니다. 다시 시도해주세요.");
        return;
      }
      const next = [...descriptors, desc];
      setDescriptors(next);
      const count = next.length;
      setCaptureCount(count);

      if (count >= TOTAL_CAPTURES) {
        setStep("processing");
        await saveToSupabase(next);
      }
    } finally {
      setCapturing(false);
    }
  };

  // ── Supabase 저장 ─────────────────────────────────────────────────────
  const saveToSupabase = async (descs: Float32Array[]) => {
    setSaveError("");
    try {
      const averaged = averageDescriptors(descs);
      const { error } = await supabase.from("face_registrations").insert({
        name: userName,
        descriptor: Array.from(averaged),
      });
      if (error) throw error;
      setStep("done");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "저장 실패";
      setSaveError(msg);
      // processing 에서 다시 capture로 돌아가 재시도 가능하게
      setStep("capture");
      setCaptureCount(0);
      setDescriptors([]);
    }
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
          <h1 className="text-white font-semibold text-base">얼굴 등록</h1>
          <p className="text-slate-500 text-xs">Face Registration</p>
        </div>
      </header>

      {/* Progress bar */}
      <div className="px-5 py-2">
        <div className="flex gap-1.5">
          {STEPS.map((s, i) => (
            <div key={s} className={`h-1 rounded-full flex-1 transition-all duration-500 ${stepIndex >= i ? "bg-accent-blue" : "bg-surface-elevated"}`} />
          ))}
        </div>
      </div>

      <div className="flex-1 px-5 pt-6 pb-8 flex flex-col">

        {/* ── STEP: name ── */}
        {step === "name" && (
          <div className="flex flex-col flex-1 animate-fade-in">
            <div className="text-center mb-8">
              <div className="w-20 h-20 rounded-2xl bg-surface-card border border-border-subtle flex items-center justify-center mx-auto mb-4">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="8" r="4" stroke="#3b82f6" strokeWidth="2" />
                  <path d="M4 20C4 17.33 8.67 16 12 16C15.33 16 20 17.33 20 20" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-white mb-2">사용자 이름 입력</h2>
              <p className="text-slate-400 text-sm">
                인증 성공 시 표시될 이름을 입력해주세요
              </p>
            </div>

            <div className="mb-6">
              <label className="block text-slate-400 text-xs font-medium mb-2 ml-1">이름</label>
              <input
                type="text"
                value={userName}
                onChange={(e) => { setUserName(e.target.value); setNameError(""); }}
                onKeyDown={(e) => e.key === "Enter" && handleNameNext()}
                placeholder="홍길동"
                maxLength={20}
                className="w-full px-4 py-4 rounded-2xl bg-surface-card border border-border-subtle text-white placeholder-slate-600 text-base focus:outline-none focus:border-accent-blue transition-colors"
              />
              {nameError && (
                <p className="text-red-400 text-xs mt-2 ml-1">{nameError}</p>
              )}
            </div>

            <button
              onClick={handleNameNext}
              className="w-full py-4 rounded-2xl bg-blue-gradient text-white font-semibold text-base shadow-glow-blue btn-press mt-auto"
            >
              다음
            </button>
          </div>
        )}

        {/* ── STEP: info ── */}
        {step === "info" && (
          <div className="flex flex-col flex-1 animate-fade-in">
            <div className="text-center mb-8">
              <div className="relative mx-auto w-24 h-24 mb-4">
                <div className="w-full h-full rounded-3xl bg-surface-card border border-border-subtle flex items-center justify-center">
                  <svg width="48" height="48" viewBox="0 0 100 100" fill="none">
                    <path d="M10 30V15H25" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
                    <path d="M75 15H90V30" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
                    <path d="M90 70V85H75" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
                    <path d="M25 85H10V70" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
                    <circle cx="42" cy="43" r="5" fill="#3b82f6" />
                    <circle cx="58" cy="43" r="5" fill="#3b82f6" />
                    <path d="M40 60C40 60 45 66 50 66C55 66 60 60 60 60" stroke="#60a5fa" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
              <h2 className="text-xl font-bold text-white mb-1">
                <span className="text-accent-blue">{userName}</span>님 안녕하세요
              </h2>
              <p className="text-slate-400 text-sm">얼굴을 {TOTAL_CAPTURES}번 촬영합니다</p>
            </div>

            <div className="space-y-3 mb-8">
              {[
                { icon: "💡", title: "밝은 환경", desc: "충분한 조명이 있는 곳에서 촬영하세요" },
                { icon: "👤", title: "정면 응시", desc: "카메라를 바라보며 자연스러운 표정 유지" },
                { icon: "🚫", title: "악세서리 제거", desc: "안경, 마스크 등을 착용하지 마세요" },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3 p-4 rounded-xl bg-surface-card border border-border-subtle">
                  <span className="text-xl flex-shrink-0">{item.icon}</span>
                  <div>
                    <p className="text-white text-sm font-medium">{item.title}</p>
                    <p className="text-slate-400 text-xs mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => setStep("capture")}
              className="w-full py-4 rounded-2xl bg-blue-gradient text-white font-semibold text-base shadow-glow-blue btn-press"
            >
              카메라 시작
            </button>
          </div>
        )}

        {/* ── STEP: capture ── */}
        {step === "capture" && (
          <div className="flex flex-col flex-1 animate-fade-in">
            {/* Progress dots */}
            <div className="flex justify-between items-center mb-4">
              <p className="text-slate-400 text-sm">
                촬영 <span className="text-white font-semibold">{captureCount}</span>
                <span className="text-slate-500"> / {TOTAL_CAPTURES}</span>
              </p>
              <div className="flex gap-2">
                {Array.from({ length: TOTAL_CAPTURES }).map((_, i) => (
                  <div key={i} className={`w-8 h-1.5 rounded-full transition-all duration-300 ${i < captureCount ? "bg-accent-blue" : "bg-surface-elevated"}`} />
                ))}
              </div>
            </div>

            <FaceCamera
              ref={cameraRef}
              onFaceDetected={handleFaceDetected}
              active={step === "capture"}
            />

            {/* Save error */}
            {saveError && (
              <div className="mt-3 flex items-start gap-2 px-3 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="text-red-400 flex-shrink-0 mt-0.5">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                  <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <p className="text-red-400 text-xs">{saveError} — 다시 촬영해주세요</p>
              </div>
            )}

            {/* Capture error */}
            {captureError && !saveError && (
              <div className="mt-3 px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle">
                <p className="text-slate-400 text-xs text-center">{captureError}</p>
              </div>
            )}

            {/* Face status */}
            <div className={`mt-3 flex items-center justify-center gap-2 py-2 px-4 rounded-xl border transition-colors ${
              faceDetected ? "bg-accent-green/10 border-accent-green/20" : "bg-surface-card border-border-subtle"
            }`}>
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${faceDetected ? "bg-accent-green" : "bg-slate-600"}`} />
              <p className={`text-sm font-medium ${faceDetected ? "text-accent-green" : "text-slate-400"}`}>
                {faceDetected ? "얼굴 감지됨 — 촬영 가능" : "얼굴을 화면 중앙에 맞춰주세요"}
              </p>
            </div>

            {/* Capture button */}
            <button
              onClick={handleCapture}
              disabled={!faceDetected || capturing}
              className={`w-full py-4 rounded-2xl font-semibold text-base transition-all duration-200 btn-press mt-4 ${
                faceDetected && !capturing
                  ? "bg-blue-gradient text-white shadow-glow-blue"
                  : "bg-surface-elevated text-slate-600 cursor-not-allowed"
              }`}
            >
              {capturing
                ? "인식 모델 로딩 중..."
                : faceDetected
                  ? `촬영 (${captureCount + 1}/${TOTAL_CAPTURES})`
                  : "얼굴 감지 대기 중..."}
            </button>
          </div>
        )}

        {/* ── STEP: processing ── */}
        {step === "processing" && (
          <div className="flex flex-col flex-1 items-center justify-center animate-fade-in">
            <div className="relative mb-6">
              <div className="w-24 h-24 rounded-full border-2 border-border-subtle">
                <div className="w-full h-full rounded-full border-4 border-accent-blue border-t-transparent animate-spin" />
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
                    stroke="#3b82f6" strokeWidth="2" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
            <p className="text-white font-semibold text-lg mb-1">데이터 저장 중...</p>
            <p className="text-slate-400 text-sm text-center">
              {TOTAL_CAPTURES}장의 특징값을 평균화해<br />Supabase에 저장하고 있습니다
            </p>
          </div>
        )}

        {/* ── STEP: done ── */}
        {step === "done" && (
          <div className="flex flex-col flex-1 items-center justify-center animate-slide-up">
            <div className="relative mb-6">
              <div className="w-24 h-24 rounded-full bg-green-gradient flex items-center justify-center shadow-glow-green">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17L4 12" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="absolute -inset-2 rounded-full bg-accent-green opacity-15 blur-xl" />
            </div>
            <p className="text-white font-bold text-xl mb-1">등록 완료!</p>
            <p className="text-slate-400 text-sm text-center mb-2">
              <span className="text-white font-medium">{userName}</span>님의 얼굴이<br />성공적으로 등록되었습니다
            </p>

            {/* DB 저장 요약 */}
            <div className="w-full mt-4 mb-8 p-4 rounded-2xl bg-surface-card border border-border-subtle">
              <div className="space-y-2.5">
                {[
                  { label: "이름", value: userName },
                  { label: "특징값 차원", value: "128 dimensions" },
                  { label: "촬영 횟수", value: `${TOTAL_CAPTURES}장 평균화` },
                  { label: "저장 위치", value: "Supabase DB" },
                ].map((r) => (
                  <div key={r.label} className="flex justify-between">
                    <span className="text-slate-500 text-sm">{r.label}</span>
                    <span className="text-white text-sm font-medium">{r.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="w-full space-y-3">
              <Link href="/verify" className="block">
                <button className="w-full py-4 rounded-2xl bg-green-gradient text-white font-semibold text-base shadow-glow-green btn-press">
                  인증 시작하기
                </button>
              </Link>
              <Link href="/" className="block">
                <button className="w-full py-4 rounded-2xl bg-surface-elevated border border-border-subtle text-slate-300 font-medium text-base btn-press">
                  홈으로 돌아가기
                </button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
