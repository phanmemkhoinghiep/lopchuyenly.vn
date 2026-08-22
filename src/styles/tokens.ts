/** Design tokens — dùng chung giữa Tailwind class & inline style. */
export const tokens = {
  color: {
    primaryNavy: '#1A365D',
    accentRed: '#A93226',
    accentRedDark: '#7A2419',
    accentRedDeep: '#5C1A12',
    bgPaper: '#F4E8D6',
    bgPaperDark: '#EBDAB9',
    bgPaperDeep: '#D9C39A',
    textMuted: '#6B5B47',
    pencilLight: '#9C8B6F',
  },
  shadow: {
    paper: '2px 3px 0 rgba(51, 51, 51, 0.18), 4px 8px 14px rgba(107, 91, 71, 0.18)',
    paperHover: '3px 5px 0 rgba(51, 51, 51, 0.22), 6px 14px 22px rgba(107, 91, 71, 0.24)',
    stampInk: 'inset 0 0 14px rgba(122, 36, 25, 0.5)',
  },
  event: {
    date: '2026-10-10T17:00:00+07:00',
    className: 'CHUYÊN LÝ 93-96',
  },
};

export type Tokens = typeof tokens;