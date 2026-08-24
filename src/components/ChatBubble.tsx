import { useEffect } from 'react';

/**
 * ChatBubble — chỉ load VietBot Live AI widget (widget.js).
 * Widget.js tự tạo bubble + iframe ở bottom-RIGHT (mặc định).
 * KHÔNG dùng Claude API nữa — chỉ duy nhất 1 bubble là VietBot Live AI.
 */
function loadVietBotWidget() {
  if (typeof window === 'undefined') return;
  if (document.getElementById('vietbot-widget-loader')) return;

  // Cấu hình widget.js (bottom-right, kích thước chuẩn)
  (window as any).VIETBOT_SITE_CONFIG = {
    position: 'bottom-right',
    width: '380px',
    height: '560px',
    bottom: '80px',
  };

  const script = document.createElement('script');
  script.id = 'vietbot-widget-loader';
  script.src = '/chat/widget.js';
  script.async = true;
  script.defer = true;
  document.body.appendChild(script);
}

export default function ChatBubble() {
  useEffect(() => {
    // Load widget.js ngay khi component mount — bubble VietBot Live AI xuất hiện
    loadVietBotWidget();
  }, []);

  // Component này KHÔNG render UI gì — widget.js tự tạo bubble + iframe
  return null;
}
