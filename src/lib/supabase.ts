/*
 * Supabase 클라이언트 + 타입 정의
 *
 * ── Supabase 대시보드에서 실행할 SQL ──────────────────────────
 *
 * create table face_registrations (
 *   id          uuid default gen_random_uuid() primary key,
 *   name        text not null,
 *   descriptor  jsonb not null,   -- 128개 float 배열
 *   created_at  timestamptz default now()
 * );
 *
 * -- 인증 없이 읽기/쓰기 허용 (개발용 — 운영 시 RLS 정책 강화 권장)
 * alter table face_registrations enable row level security;
 * create policy "allow_all" on face_registrations for all using (true) with check (true);
 *
 * ─────────────────────────────────────────────────────────────
 */

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(url, key);

export interface FaceRegistration {
  id: string;
  name: string;
  descriptor: number[]; // 128-element float array
  created_at: string;
}
