import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import AuthGate from '../components/auth/AuthGate';
import type { RosterMember } from '@/content/roster';
import PaperCard from '../components/shared/PaperCard';
import MaskingTape from '../components/shared/MaskingTape';
import Stamp from '../components/shared/Stamp';

interface FeedItem {
  id: number;
  type: 'photo' | 'video' | 'post';
  file_name?: string;
  view_url?: string;
  drive_file_id?: string;
  title?: string;
  content?: string;
  excerpt?: string;
  description?: string;
  uploader_name?: string;
  uploaded_at: string;
  like_count: number;
  comment_count: number;
}

export default function KyUc() {
  return (
    <AuthGate pageTitle="Ký Ức 30 Năm">
      {(claim: RosterMember) => <KyUcContent claim={claim} />}
    </AuthGate>
  );
}

function KyUcContent({ claim }: { claim: RosterMember }) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<{ items: FeedItem[] }>('/feed/ky_uc')
      .then((data) => setItems(data.items || []))
      .catch((err: ApiError) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="py-12 px-4">
      <div className="mx-auto max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="font-brush text-navy text-5xl mb-4">Ký Ức</h1>
          <p className="font-handwriting text-navy/80 text-2xl mb-4">Mỗi kỷ vật, một câu chuyện</p>
          <p className="font-serif text-ink-muted text-sm">Xin chào {claim.name}!</p>
        </div>

        {loading ? (
          <p className="text-center font-handwriting text-ink-muted">Đang tải...</p>
        ) : error ? (
          <p className="text-center font-handwriting text-red">{error}</p>
        ) : items.length === 0 ? (
          <PaperCard rotate={-1} className="text-center">
            <MaskingTape />
            <p className="font-handwriting text-ink-muted text-xl">Chưa có kỷ vật nào.</p>
          </PaperCard>
        ) : (
          <div className="space-y-6">
            {items.map((item, i) => (
              <PaperCard key={item.id} rotate={i % 2 === 0 ? -1 : 1}>
                <MaskingTape />
                <Stamp>{item.type}</Stamp>

                {item.type === 'photo' && item.view_url && (
                  <img
                    src={item.view_url}
                    alt={item.description || item.file_name}
                    className="w-full rounded my-3"
                    loading="lazy"
                  />
                )}

                {item.type === 'video' && item.drive_file_id && (
                  <div className="my-3">
                    <iframe
                      src={`https://drive.google.com/file/d/${item.drive_file_id}/preview`}
                      className="w-full aspect-video rounded border border-paper-deep"
                      allow="autoplay; encrypted-media"
                      allowFullScreen
                    />
                  </div>
                )}

                {item.type === 'post' && (
                  <>
                    {item.title && <h2 className="font-serif text-navy text-2xl font-bold mt-3">{item.title}</h2>}
                    <p className="font-serif text-navy/80 my-3 whitespace-pre-wrap">
                      {item.content || item.excerpt}
                    </p>
                  </>
                )}

                {item.description && item.type !== 'post' && (
                  <p className="font-handwriting text-navy/80 text-lg my-3">{item.description}</p>
                )}

                <div className="flex items-center justify-between text-sm font-sans text-ink-muted mt-4 pt-3 border-t border-paper-deep/40">
                  <span>Đăng bởi {item.uploader_name || '?'}</span>
                  <span className="flex items-center gap-3">
                    <span>♥ {item.like_count}</span>
                    <span>💬 {item.comment_count}</span>
                  </span>
                </div>
              </PaperCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}