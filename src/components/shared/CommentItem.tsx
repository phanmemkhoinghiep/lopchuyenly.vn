/**
 * CommentItem — render 1 comment + nút like. Dùng chung cho Ký Ức + Kỷ Yếu.
 *
 * Variants:
 *   - "modal" : bong bóng nổi (header + nội dung + nút like) — cho modal chi tiết ảnh
 *   - "compact" : dòng gọn trong danh sách — cho compare slider comments
 */
import { formatTime, type BaseComment } from '@/lib/commentHelpers';

interface CommonProps {
  comment: BaseComment;
  onToggleLike: (commentId: number) => void;
}

interface ModalVariantProps extends CommonProps {
  variant?: 'modal';
}

interface CompactVariantProps extends CommonProps {
  variant: 'compact';
}

type Props = ModalVariantProps | CompactVariantProps;

export default function CommentItem(props: Props) {
  const { comment, onToggleLike } = props;
  const variant = props.variant ?? 'modal';

  const likeBtnClass =
    'flex items-center gap-1 font-handwriting transition-colors ' +
    (variant === 'compact' ? 'text-xs' : 'text-sm') +
    ' ' +
    (comment.liked ? 'text-red' : 'text-ink/40 hover:text-red');

  if (variant === 'compact') {
    return (
      <div className="px-3 py-2 bg-paper/60 border border-ink/10 rounded text-left">
        <p className="font-handwriting text-navy text-sm">{comment.user_name || 'Bạn'}</p>
        <p className="font-serif text-ink/80 text-sm whitespace-pre-wrap mb-1">{comment.content}</p>
        <button
          type="button"
          onClick={() => onToggleLike(comment.id)}
          className={likeBtnClass}
          title="Thích bình luận"
        >
          <span role="img" aria-label="heart">{comment.liked ? '❤️' : '🤍'}</span>
          <span>{comment.like_count || 0}</span>
        </button>
      </div>
    );
  }

  // modal variant
  return (
    <div className="flex gap-3">
      <div className="shrink-0 w-9 h-9 rounded-full bg-paper-dark text-navy font-brush text-lg flex items-center justify-center">
        {(comment.user_name || '?').slice(0, 1).toUpperCase()}
      </div>
      <div className="flex-1 bg-paper-dark/50 border border-paper-deep/50 rounded px-3 py-2">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-serif text-navy font-bold text-sm">
            {comment.user_name}
          </span>
          <span className="font-sans text-ink-muted text-xs">
            {formatTime(comment.created_at)}
          </span>
        </div>
        <p className="font-sans text-navy/90 text-sm whitespace-pre-wrap break-words mb-1">
          {comment.content}
        </p>
        <button
          type="button"
          onClick={() => onToggleLike(comment.id)}
          className={likeBtnClass}
          title="Thích bình luận"
        >
          <span role="img" aria-label="heart">{comment.liked ? '❤️' : '🤍'}</span>
          <span>{comment.like_count || 0}</span>
        </button>
      </div>
    </div>
  );
}