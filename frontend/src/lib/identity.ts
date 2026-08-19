/**
 * Claim identity — chọn "Bạn là ai" trong 44 thành viên.
 * Mỗi email được claim 1 lần, lưu trong localStorage.
 */
import type { RosterMember } from '@/content/roster';

const KEY = (email: string) => `cl_claim:${email}`;

export function getClaimedMember(email: string | null | undefined): RosterMember | null {
  if (!email) return null;
  const raw = localStorage.getItem(KEY(email));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as RosterMember;
  } catch {
    return null;
  }
}

export function setClaim(email: string, member: RosterMember) {
  localStorage.setItem(KEY(email), JSON.stringify(member));
}

export function clearClaim(email: string) {
  localStorage.removeItem(KEY(email));
}