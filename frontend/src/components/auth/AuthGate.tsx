import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/lib/auth';
import { getClaimedMember, setClaim as persistClaim } from '@/lib/identity';
import type { RosterMember } from '@/content/roster';
import ClaimGate from './ClaimGate';
import PaperCard from '../shared/PaperCard';
import MaskingTape from '../shared/MaskingTape';
import Stamp from '../shared/Stamp';

type ChildrenRender = (claim: RosterMember) => ReactNode;

interface AuthGateProps {
  pageTitle: string;
  children: ReactNode | ChildrenRender;
}

export default function AuthGate({ pageTitle, children }: AuthGateProps) {
  const { user, profile, isGuest, loading, configured, signIn } = useAuth();
  const [claim, setClaimState] = useState<RosterMember | null>(null);

  useEffect(() => {
    setClaimState(getClaimedMember(user?.email));
  }, [user?.email]);

  if (!configured) {
    return <DemoBanner />;
  }

  if (loading || (user && !profile)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="font-handwriting text-ink-muted text-lg">Đang kiểm tra quyền truy cập…</p>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen pageTitle={pageTitle} onSignIn={signIn} />;
  }

  if (isGuest) {
    return <GuestScreen email={user.email || ''} />;
  }

  if (!claim) {
    return (
      <ClaimGate
        email={user.email || ''}
        onClaimed={(m) => {
          // Lưu dưới key email đang đăng nhập (KHÔNG dùng gmail của member vì phần lớn null)
          persistClaim(user.email || '', m);
          setClaimState(m);
        }}
      />
    );
  }

  return (
    <>
      {typeof children === 'function' ? children(claim) : children}
    </>
  );
}

function LoginScreen({ pageTitle, onSignIn }: { pageTitle: string; onSignIn: () => void | Promise<void> }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12">
      <PaperCard rotate={-1} style={{ maxWidth: 'md', width: '100%', textAlign: 'center' }}>
        <MaskingTape />
        <Stamp>✓ khu vực riêng</Stamp>
        <h2 className="font-serif font-bold text-navy text-3xl mb-3">{pageTitle}</h2>
        <p className="font-serif text-navy/80 text-sm sm:text-base mb-6 leading-relaxed">
          Đây là không gian riêng của tập thể Chuyên Lý 93-96. Vui lòng đăng nhập bằng Gmail đã được lớp phê duyệt.
        </p>
        <button
          type="button"
          onClick={() => onSignIn()}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-navy text-paper font-serif font-bold rounded hover:bg-red transition-colors"
          style={{ boxShadow: '2px 3px 0 rgba(122, 36, 25, 0.4)' }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M21 12.2c0-.7-.06-1.3-.18-1.9H12v3.6h5.1c-.22 1.18-.9 2.18-1.92 2.85v2.36h3.1c1.82-1.68 2.86-4.15 2.86-7.06z" fill="#4285F4" />
            <path d="M12 21c2.6 0 4.78-.86 6.37-2.34l-3.1-2.4c-.86.58-1.96.92-3.27.92-2.5 0-4.62-1.7-5.38-3.98H3.4v2.5C4.98 18.7 8.27 21 12 21z" fill="#34A853" />
            <path d="M6.62 13.2A6 6 0 016.27 12c0-.42.07-.83.2-1.2V8.3H3.4A9 9 0 003 12c0 1.45.35 2.82.97 4.04l2.65-2.84z" fill="#FBBC04" />
            <path d="M12 6.5c1.42 0 2.7.5 3.7 1.46l2.78-2.78C16.78 3.62 14.6 2.7 12 2.7 8.27 2.7 4.98 5 3.4 8.3l3.22 2.5C7.38 8.16 9.5 6.5 12 6.5z" fill="#EA4335" />
          </svg>
          Đăng nhập với Google
        </button>
        <p className="font-handwriting text-ink-muted text-sm mt-6">
          (Chỉ Gmail trong danh sách lớp mới truy cập được.)
        </p>
      </PaperCard>
    </div>
  );
}

function GuestScreen({ email }: { email: string }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12">
      <PaperCard rotate={1} style={{ maxWidth: 'md', width: '100%', textAlign: 'center' }}>
        <MaskingTape />
        <Stamp>✗ không thuộc lớp</Stamp>
        <h2 className="font-serif font-bold text-navy text-3xl mb-3">Bạn là khách</h2>
        <p className="font-serif text-navy/80 text-sm sm:text-base mb-4 leading-relaxed">
          Gmail <strong>{email}</strong> không nằm trong danh sách 44 thành viên lớp Chuyên Lý 93-96.
        </p>
        <p className="font-serif text-navy/80 text-sm sm:text-base mb-6 leading-relaxed">
          Bạn có thể xem <strong>Ký Ức</strong> và like ảnh, nhưng không truy cập được mục <strong>Kỷ Yếu</strong> riêng.
        </p>
        <a
          href="/ky-uc"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-navy text-paper font-serif font-bold rounded hover:bg-red transition-colors"
          style={{ boxShadow: '2px 3px 0 rgba(122, 36, 25, 0.4)' }}
        >
          → Về trang Ký Ức
        </a>
      </PaperCard>
    </div>
  );
}

function DemoBanner() {
  return (
    <div className="bg-red/10 border-y border-red/30">
      <div className="mx-auto max-w-6xl px-4 py-1.5 text-center">
        <p className="font-stamp text-[10px] text-red uppercase tracking-[0.25em]">
          // Demo mode — Firebase chưa cấu hình, mọi nội dung đều mở
        </p>
      </div>
    </div>
  );
}
