const shapes = {
  fir:<path d="m12 2-6 8h3l-5 5h4l-5 5h18l-5-5h4l-5-5h3zM12 20v2"/> ,
  hanger: <path d="M9.6 5a2.4 2.4 0 1 1 3.2 2.3c-.6.2-.8.6-.8 1.2V10L2.7 16a1.3 1.3 0 0 0 .7 2.4h17.2a1.3 1.3 0 0 0 .7-2.4L12 10" />,
  search: <><circle cx="10.6" cy="10.6" r="7.1"/><path d="m16 16 5 5"/></>,
  diamond: <path d="M6 4.5h12l4 5L12 21 2 9.5zM2 9.5h20M10 4.5l-3 5L12 21l5-11.5-3-5"/>,
  user: <><circle cx="12" cy="8" r="4.3"/><path d="M4.2 21c.2-4 3.2-6 7.8-6s7.6 2 7.8 6"/></>,
  friends: <><circle cx="9" cy="8" r="3.6"/><path d="M2 20c0-3.8 2.8-6 7-6s7 2.2 7 6M16.5 4.7a3.6 3.6 0 0 1 0 6.7M18 14.5c2.6.7 4 2.6 4 5.5"/></>,
  bag: <path d="M4.5 7.5h15L21 21H3zM8 9V6a4 4 0 1 1 8 0v3"/>,
  gift: <path d="M2.5 8.5h19v4h-19zM4 13v8h16v-8M12 8.5V21M12 8.5c0-5.8-5.3-7.9-6.5-4.1-.9 2.9 2.6 4.1 6.5 4.1Zm0 0c0-5.8 5.3-7.9 6.5-4.1.9 2.9-2.6 4.1-6.5 4.1Z"/>,
  spark: <path d="M10 4c.8 6.5 2.6 8.2 8 9-5.4.9-7.2 2.5-8 9-.8-6.5-2.6-8.1-8-9 5.4-.8 7.2-2.5 8-9ZM19 2v6m-3-3h6"/>,
  heart: <path d="M12 21C9.4 18.5 2.2 14 2.2 8.2A5.2 5.2 0 0 1 12 5.7a5.2 5.2 0 0 1 9.8 2.5C21.8 14 14.6 18.5 12 21Z"/>,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6"/>,
  check: <path d="m4 12 5 5L20 6"/>,
};

export default function StudioIcon({ name, size = 22, filled = false }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {shapes[name]}
    </svg>
  );
}
