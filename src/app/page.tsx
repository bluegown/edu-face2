"use client";

import Link from "next/link";
import { useState } from "react";

export default function Home() {
  const [activeBtn, setActiveBtn] = useState<string | null>(null);

  return (
    <main className="flex flex-col min-h-screen bg-surface">
      {/* Status bar spacer */}
      <div className="h-12 safe-area-top" />

      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-gradient flex items-center justify-center shadow-glow-blue">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-white">
              <path
                d="M12 2C9.79 2 8 3.79 8 6C8 8.21 9.79 10 12 10C14.21 10 16 8.21 16 6C16 3.79 14.21 2 12 2Z"
                fill="currentColor"
              />
              <path
                d="M4 20C4 17.33 9.33 16 12 16C14.67 16 20 17.33 20 20V22H4V20Z"
                fill="currentColor"
                opacity="0.7"
              />
              <circle cx="19" cy="7" r="4" fill="#3b82f6" />
              <path d="M17.5 7L18.5 8L21 5.5" stroke="white" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="text-white font-semibold text-base tracking-wide">FaceAuth</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-accent-green animate-pulse-slow" />
          <span className="text-accent-green text-xs font-medium">보안 연결</span>
        </div>
      </header>

      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center px-6 pt-8 pb-4">
        {/* Icon */}
        <div className="relative mb-8">
          <div className="w-28 h-28 rounded-3xl bg-card-gradient border border-border-subtle flex items-center justify-center shadow-card">
            {/* Face scan illustration */}
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
              {/* Scan corners */}
              <path d="M8 20V10H18" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M46 10H56V20" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M56 44V54H46" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M18 54H8V44" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              {/* Face */}
              <circle cx="32" cy="30" r="14" stroke="#60a5fa" strokeWidth="1.5" strokeDasharray="2 2" />
              {/* Eyes */}
              <circle cx="26" cy="27" r="2.5" fill="#3b82f6" />
              <circle cx="38" cy="27" r="2.5" fill="#3b82f6" />
              {/* Smile */}
              <path d="M26 35C26 35 28.5 38 32 38C35.5 38 38 35 38 35" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" />
              {/* Scan line */}
              <line x1="14" y1="30" x2="50" y2="30" stroke="#3b82f6" strokeWidth="1" opacity="0.4" />
              <circle cx="32" cy="30" r="2" fill="#3b82f6" opacity="0.6" />
            </svg>
          </div>
          {/* Glow ring */}
          <div className="absolute inset-0 rounded-3xl bg-accent-blue opacity-10 blur-xl -z-10 scale-125" />
        </div>

        {/* Title */}
        <div className="text-center mb-3">
          <h1 className="text-2xl font-bold text-white tracking-tight">
            얼굴 인증 시스템
          </h1>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            AI 기반 안면 인식으로<br />
            빠르고 안전한 인증을 경험하세요
          </p>
        </div>

        {/* Trust badges */}
        <div className="flex items-center gap-4 mt-4 mb-10">
          {[
            { icon: "🔒", label: "AES-256" },
            { icon: "⚡", label: "0.3초 인증" },
            { icon: "🛡️", label: "오프라인" },
          ].map((badge) => (
            <div key={badge.label} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-elevated border border-border-subtle">
              <span className="text-xs">{badge.icon}</span>
              <span className="text-xs text-slate-400 font-medium">{badge.label}</span>
            </div>
          ))}
        </div>

        {/* Action Cards */}
        <div className="w-full space-y-4">
          {/* 얼굴 등록 버튼 */}
          <Link href="/register" className="block w-full">
            <button
              className="w-full group relative overflow-hidden rounded-2xl p-px btn-press"
              onTouchStart={() => setActiveBtn("register")}
              onTouchEnd={() => setActiveBtn(null)}
              onMouseDown={() => setActiveBtn("register")}
              onMouseUp={() => setActiveBtn(null)}
            >
              {/* Gradient border */}
              <div className="absolute inset-0 rounded-2xl bg-blue-gradient" />
              {/* Inner content */}
              <div className={`relative flex items-center gap-4 px-5 py-5 rounded-2xl transition-colors duration-150 ${activeBtn === "register" ? "bg-surface-elevated" : "bg-surface-card"}`}>
                <div className="w-12 h-12 rounded-xl bg-blue-gradient flex items-center justify-center shadow-glow-blue flex-shrink-0">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="8" r="4" fill="white" />
                    <path d="M4 18C4 15.33 8.67 14 12 14" stroke="white" strokeWidth="2" strokeLinecap="round" />
                    <circle cx="18" cy="17" r="4" stroke="white" strokeWidth="1.8" />
                    <path d="M16.5 17H19.5M18 15.5V18.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="flex-1 text-left">
                  <p className="text-white font-semibold text-base">얼굴 등록</p>
                  <p className="text-slate-400 text-xs mt-0.5">처음 사용자 얼굴 데이터 등록</p>
                </div>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-accent-blue-light flex-shrink-0">
                  <path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </button>
          </Link>

          {/* 인증 시작 버튼 */}
          <Link href="/verify" className="block w-full">
            <button
              className="w-full group relative overflow-hidden rounded-2xl btn-press"
              onTouchStart={() => setActiveBtn("verify")}
              onTouchEnd={() => setActiveBtn(null)}
              onMouseDown={() => setActiveBtn("verify")}
              onMouseUp={() => setActiveBtn(null)}
            >
              <div className={`relative flex items-center gap-4 px-5 py-5 rounded-2xl border transition-colors duration-150 ${activeBtn === "verify" ? "bg-surface-elevated border-border" : "bg-surface-card border-border-subtle"}`}>
                <div className="w-12 h-12 rounded-xl bg-green-gradient flex items-center justify-center shadow-glow-green flex-shrink-0">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                    {/* Face scan */}
                    <path d="M4 8V5C4 4.45 4.45 4 5 4H8" stroke="white" strokeWidth="2" strokeLinecap="round" />
                    <path d="M20 8V5C20 4.45 19.55 4 19 4H16" stroke="white" strokeWidth="2" strokeLinecap="round" />
                    <path d="M4 16V19C4 19.55 4.45 20 5 20H8" stroke="white" strokeWidth="2" strokeLinecap="round" />
                    <path d="M20 16V19C20 19.55 19.55 20 19 20H16" stroke="white" strokeWidth="2" strokeLinecap="round" />
                    <circle cx="9" cy="10" r="1.5" fill="white" />
                    <circle cx="15" cy="10" r="1.5" fill="white" />
                    <path d="M9 14.5C9 14.5 10.5 16 12 16C13.5 16 15 14.5 15 14.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="flex-1 text-left">
                  <p className="text-white font-semibold text-base">인증 시작</p>
                  <p className="text-slate-400 text-xs mt-0.5">얼굴 인식으로 본인 확인</p>
                </div>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-accent-green-light flex-shrink-0">
                  <path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </button>
          </Link>
        </div>

        {/* Info notice */}
        <div className="mt-6 w-full flex items-start gap-3 px-4 py-3.5 rounded-xl bg-surface-elevated border border-border-subtle">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-accent-blue flex-shrink-0 mt-0.5">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
            <path d="M12 8V12M12 16H12.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <p className="text-slate-400 text-xs leading-relaxed">
            얼굴 데이터는 기기 내에서만 처리되며 외부 서버로 전송되지 않습니다.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-4 safe-area-bottom">
        <div className="flex items-center justify-center gap-2">
          <div className="w-1 h-1 rounded-full bg-slate-600" />
          <p className="text-slate-600 text-xs">보안 인증 · Privacy Protected</p>
          <div className="w-1 h-1 rounded-full bg-slate-600" />
        </div>
      </footer>
    </main>
  );
}
