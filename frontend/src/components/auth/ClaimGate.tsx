import { useEffect, useState } from 'react';
import type { RosterMember } from '@/content/roster';
import { NAMES } from '@/content/roster';
import PaperCard from '../shared/PaperCard';
import MaskingTape from '../shared/MaskingTape';
import Stamp from '../shared/Stamp';
import { tokens } from '@/styles/tokens';

interface ClaimGateProps {
  email: string;
  onClaimed: (member: RosterMember) => void;
}

export default function ClaimGate({ email, onClaimed }: ClaimGateProps) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<RosterMember | null>(null);

  // Chỉ hiển thị members có gmail khớp với email đăng nhập
  const filtered = NAMES.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase()) &&
    (m.gmail?.toLowerCase() === email.toLowerCase() || m.gmail === null)
  );

  // Nếu có member có gmail == email thì tự động auto-claim luôn
  const autoMember = NAMES.find((m) => m.gmail?.toLowerCase() === email.toLowerCase());
  useEffect(() => {
    if (autoMember) {
      onClaimed(autoMember);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClaim = () => {
    if (selected) {
      // Lưu claim do AuthGate xử lý (key theo email đang đăng nhập)
      onClaimed(selected);
    }
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12">
      <PaperCard rotate={1} style={{ maxWidth: 'lg', width: '100%', textAlign: 'center' }}>
        <MaskingTape />
        <Stamp>✓ xác nhận danh tính</Stamp>
        <h2 className="font-serif font-bold text-navy text-3xl mb-2">Bạn là ai?</h2>
        <p className="font-serif text-navy/80 text-sm sm:text-base mb-4 leading-relaxed">
          Chọn tên của bạn trong danh sách lớp để xác nhận danh tính.
        </p>
        <p className="font-handwriting text-ink-muted text-base mb-6">
          Chỉ cần chọn 1 lần — browser sẽ nhớ.
        </p>

        {/* Search */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="Tìm tên của bạn…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-3 bg-paper border border-paper-deep rounded focus:outline-none focus:border-navy font-serif text-navy placeholder:text-ink-muted/50"
            style={{ boxShadow: tokens.shadow.paper }}
          />
        </div>

        {/* List */}
        <div className="max-h-[300px] overflow-y-auto mb-6 px-2" style={{ maxHeight: '300px' }}>
          {filtered.length === 0 ? (
            <p className="font-handwriting text-ink-muted py-8">Không tìm thấy tên nào.</p>
          ) : (
            filtered.map((member) => (
              <button
                key={member.id}
                type="button"
                onClick={() => setSelected(member)}
                className={`w-full text-left px-4 py-3 mb-2 rounded border transition-all ${
                  selected?.id === member.id
                    ? 'border-red bg-red/5 text-red font-bold'
                    : 'border-paper-deep hover:border-navy/50 hover:bg-navy/5'
                }`}
              >
                {member.name}
              </button>
            ))
          )}
        </div>

        {/* Confirm */}
        {selected && (
          <button
            type="button"
            onClick={handleClaim}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-navy text-paper font-serif font-bold rounded hover:bg-red transition-colors"
            style={{ boxShadow: tokens.shadow.paper }}
          >
            ✓ Tôi là {selected.name}
          </button>
        )}
      </PaperCard>
    </div>
  );
}