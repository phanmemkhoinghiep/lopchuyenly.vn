import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import AuthGate from '../components/auth/AuthGate';
import type { RosterMember } from '@/content/roster';
import { tokens } from '@/styles/tokens';
import PaperCard from '../components/shared/PaperCard';
import MaskingTape from '../components/shared/MaskingTape';
import Stamp from '../components/shared/Stamp';
import Polaroid from '../components/kyy/Polaroid';
import Lightbox from '../components/kyy/Lightbox';
import ImageComparisonSlider from '../components/kyy/ImageComparisonSlider';

interface PhotoItem {
  id: number;
  file_name: string;
  drive_file_id: string;
  view_url: string;
  uploader_id: number;
  kind: 'ca_nhan' | 'tap_the';
  album: 'ky_yeu' | 'ky_uc';
  slot: 'past' | 'now' | 'face' | null;
  description?: string;
  uploaded_at: string;
}

type SlotKey = 'past' | 'now' | 'face';

const SLOT_LABEL: Record<SlotKey, string> = {
  past: 'Ngày ấy',
  now: 'Bây giờ',
  face: 'Mặt vẫn vậy',
};

export default function KyYeu() {
  return (
    <AuthGate pageTitle="Kỷ Yếu 30 Năm">
      {(claim: RosterMember) => <KyYeuContent claim={claim} />}
    </AuthGate>
  );
}

function KyYeuContent({ claim }: { claim: RosterMember }) {
  const { user } = useAuth();
  const [slot, setSlot] = useState<SlotKey>('past');
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);

  const isAdmin = user?.email === 'mr.caotheanh@gmail.com';

  useEffect(() => {
    setLoading(true);
    api.get<{ photos: PhotoItem[] }>(`/feed/ky_yeu?slot=${slot}`)
      .then((data) => {
        setPhotos(data.photos || []);
        setError(null);
      })
      .catch((err: ApiError) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slot]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('album', 'ky_yeu');
      form.append('slot', slot);
      form.append('kind', 'ca_nhan');
      form.append('visibility', 'members');
      await api.postForm('/upload/photo', form);
      const data = await api.get<{ photos: PhotoItem[] }>(`/feed/ky_yeu?slot=${slot}`);
      setPhotos(data.photos || []);
    } catch (err: any) {
      alert(err.message || 'Upload lỗi');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="py-12 px-4">
      <div className="mx-auto max-w-6xl">
        <div className="text-center mb-8">
          <h1 className="font-brush text-navy text-5xl mb-4">Kỷ Yếu</h1>
          <p className="font-handwriting text-navy/80 text-2xl mb-4">30 năm, một góc nhìn</p>
          <p className="font-serif text-ink-muted text-sm">Xin chào {claim.name}!</p>
        </div>

        {/* Slot tabs */}
        <div className="flex flex-wrap justify-center gap-3 mb-8">
          {(Object.keys(SLOT_LABEL) as SlotKey[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSlot(s)}
              className={`px-4 py-2 font-serif font-bold rounded transition-all ${
                slot === s
                  ? 'bg-navy text-paper'
                  : 'bg-paper text-navy border border-paper-deep hover:bg-paper-dark'
              }`}
              style={{ boxShadow: tokens.shadow.paper }}
            >
              {SLOT_LABEL[s]}
            </button>
          ))}
        </div>

        {/* Upload (admin) */}
        {isAdmin && (
          <PaperCard rotate={-1} className="mb-8">
            <div className="flex items-center gap-4">
              <label className="font-serif text-navy font-bold">
                Upload ảnh:
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUpload}
                  disabled={uploading}
                  className="ml-3 font-sans text-sm"
                />
              </label>
              {uploading && <span className="font-handwriting text-ink-muted">Đang upload...</span>}
            </div>
          </PaperCard>
        )}

        {/* Comparison slider */}
        {photos.length >= 2 && (
          <div className="mb-12">
            <PaperCard rotate={1}>
              <MaskingTape />
              <Stamp>Trước / Sau</Stamp>
              <h2 className="font-serif text-navy text-2xl font-bold mb-4 text-center">So sánh nhanh</h2>
              <ImageComparisonSlider
                beforeSrc={photos[0].view_url}
                afterSrc={photos[1].view_url}
              />
            </PaperCard>
          </div>
        )}

        {/* Photo grid */}
        {loading ? (
          <p className="text-center font-handwriting text-ink-muted">Đang tải...</p>
        ) : error ? (
          <p className="text-center font-handwriting text-red">{error}</p>
        ) : photos.length === 0 ? (
          <PaperCard rotate={-1} className="text-center">
            <MaskingTape />
            <p className="font-handwriting text-ink-muted text-xl">Chưa có ảnh nào trong mục này.</p>
          </PaperCard>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {photos.map((photo, i) => (
              <Polaroid
                key={photo.id}
                src={photo.view_url}
                caption={photo.description || photo.file_name}
                rotate={((i * 137) % 7) - 3}
                onClick={() => setLightboxIdx(i)}
              />
            ))}
          </div>
        )}

        {/* Lightbox */}
        <Lightbox open={lightboxIdx !== null} onClose={() => setLightboxIdx(null)}>
          {lightboxIdx !== null && photos[lightboxIdx] && (
            <img
              src={photos[lightboxIdx].view_url}
              alt={photos[lightboxIdx].description || photos[lightboxIdx].file_name}
              className="max-w-full max-h-[90vh] object-contain"
            />
          )}
        </Lightbox>
      </div>
    </div>
  );
}