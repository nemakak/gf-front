const shapes = {
  fir:<path d="m12 2-6 8h3l-5 5h4l-5 5h18l-5-5h4l-5-5h3zM12 20v2"/> ,
  hanger: <path d="M9.6 5a2.4 2.4 0 1 1 3.2 2.3c-.6.2-.8.6-.8 1.2V10L2.7 16a1.3 1.3 0 0 0 .7 2.4h17.2a1.3 1.3 0 0 0 .7-2.4L12 10" />,
  search: <><circle cx="10.6" cy="10.6" r="7.1"/><path d="m16 16 5 5"/></>,
  diamond:<><path d="M6 4h12l4 6-10 11L2 10zM2 10h20M12 4l-5 6 5 11 5-11z"/><path d="m6 4 1 6m11-6-1 6" strokeWidth="1"/></>,
  user: <><circle cx="12" cy="8" r="4.3"/><path d="M4.2 21c.2-4 3.2-6 7.8-6s7.6 2 7.8 6"/></>,
  friends: <><circle cx="9" cy="8" r="3.6"/><path d="M2 20c0-3.8 2.8-6 7-6s7 2.2 7 6M16.5 4.7a3.6 3.6 0 0 1 0 6.7M18 14.5c2.6.7 4 2.6 4 5.5"/></>,
  bag:<><path fill="#17513e" d="M5 7h14l2 12q0 2-2 2H5q-2 0-2-2z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/><path fill="#a81d1d" strokeWidth="1" d="m12 11 1.3 2.8L16 15l-2.7 1.2L12 19l-1.3-2.8L8 15l2.7-1.2z"/></>,
  gift: <><path fill="#9d2226" d="M4 10h16v10q0 1-1 1H5q-1 0-1-1z"/><path fill="#17513e" d="M2.5 8h19v4h-19z"/><path d="M12 8v13M12 8C8 8 4 7 5 4c1-3 6-1 7 4Zm0 0c4 0 8-1 7-4-1-3-6-1-7 4Z"/></>,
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
