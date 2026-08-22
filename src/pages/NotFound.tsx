import { Link } from 'react-router-dom';
import { tokens } from '@/styles/tokens';
import { AtomLogo } from '../components/shared/Icons';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="text-center">
        <AtomLogo size={120} className="mx-auto mb-6 opacity-30" />
        <h1 className="font-brush text-navy text-8xl mb-4">404</h1>
        <p className="font-handwriting text-navy/80 text-2xl mb-8">
          Trang bạn tìm không tồn tại.
        </p>
        <Link to="/">
          <button
            type="button"
            className="inline-flex items-center gap-2 px-6 py-3 bg-navy text-paper font-serif font-bold rounded hover:bg-red transition-colors"
            style={{ boxShadow: tokens.shadow.paper }}
          >
            ← Về trang chủ
          </button>
        </Link>
      </div>
    </div>
  );
}