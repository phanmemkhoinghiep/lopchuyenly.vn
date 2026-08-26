/**
 * CategoryFilter — horizontal scrollable chips lọc chuyên mục tin tức.
 * Active chip: red filled. Inactive: paper-deep border.
 */
import { motion } from 'framer-motion';
import { tokens } from '@/styles/tokens';

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface CategoryFilterProps {
  categories: Category[];
  selected: number | null;  // null = "Tất cả"
  onSelect: (categoryId: number | null) => void;
  loading?: boolean;
}

export default function CategoryFilter({
  categories,
  selected,
  onSelect,
  loading,
}: CategoryFilterProps) {
  const all = [{ id: -1, name: 'Tất cả', slug: 'all' } as Category, ...categories];

  return (
    <div className="flex gap-2 overflow-x-auto py-2 -mx-2 px-2">
      {loading && (
        <span className="font-handwriting text-ink-muted text-sm self-center">
          Đang tải chuyên mục…
        </span>
      )}
      {!loading && all.map((cat) => {
        const isActive = (cat.id === -1 && selected === null) || cat.id === selected;
        return (
          <motion.button
            key={cat.id}
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => onSelect(cat.id === -1 ? null : cat.id)}
            className={`shrink-0 px-4 py-2 rounded-full font-stamp text-xs uppercase tracking-wider transition-colors border ${
              isActive
                ? 'bg-red text-paper border-red'
                : 'bg-paper text-navy border-paper-deep hover:bg-paper-dark'
            }`}
            style={isActive ? { boxShadow: tokens.shadow.paper } : undefined}
          >
            {cat.name}
          </motion.button>
        );
      })}
    </div>
  );
}