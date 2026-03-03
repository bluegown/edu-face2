/**
 * 얼굴 특징값(descriptor) 비교 유틸리티
 *
 * face-api.js 128차원 벡터 기준:
 *   - 동일인 (같은 조건)     : distance 0.0 ~ 0.25  → score 75~100%
 *   - 동일인 (다른 조건)     : distance 0.25 ~ 0.45 → score 55~75%
 *   - 다른 사람              : distance 0.5+        → score 50%~
 *   - 인증 통과 임계값       : score >= 90  (distance < 0.1)
 */

import type { FaceRegistration } from "./supabase";

/** 유클리드 거리 계산 */
export function euclideanDistance(
  a: Float32Array | number[],
  b: Float32Array | number[]
): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

/**
 * 거리 → 일치율 (0~100%)
 * distance 0.0 → 100%  |  distance 0.1 → 90%  |  distance 1.0 → 0%
 */
export function distanceToScore(distance: number): number {
  return Math.round(Math.max(0, Math.min(100, (1 - distance) * 100)));
}

/** 여러 descriptor 평균 (등록 시 3장 평균화) */
export function averageDescriptors(descriptors: Float32Array[]): Float32Array {
  const len = descriptors[0].length;
  const avg = new Float32Array(len);
  for (const d of descriptors) {
    for (let i = 0; i < len; i++) avg[i] += d[i] / descriptors.length;
  }
  return avg;
}

export interface MatchResult {
  matchScore: number;   // 0~100
  distance: number;
  name: string;
  id: string;
}

export const AUTH_THRESHOLD = 90; // 일치율 90% 이상 시 인증 완료

/**
 * 촬영된 descriptor를 Supabase 등록 목록과 비교해 최고 일치 항목 반환
 */
export function findBestMatch(
  target: Float32Array,
  candidates: FaceRegistration[]
): MatchResult | null {
  if (candidates.length === 0) return null;

  let best: MatchResult | null = null;

  for (const c of candidates) {
    const distance = euclideanDistance(target, c.descriptor);
    const matchScore = distanceToScore(distance);

    if (!best || matchScore > best.matchScore) {
      best = { matchScore, distance, name: c.name, id: c.id };
    }
  }

  return best;
}
