// One 24px grid for navigation, product groups and account actions.
const shapes = {
  hanger: <><path d="M9.5 6a2.55 2.55 0 1 1 4.1 2c-1.1.7-1.6 1-1.6 2.2l-9.2 6.1A1.45 1.45 0 0 0 3.6 19h16.8a1.45 1.45 0 0 0 .8-2.7L12 10.2"/><path d="m8 13 4 2 4-2"/></>,
  search: <><circle cx="10.6" cy="10.6" r="7.5"/><path d="m16 16 5.2 5.2M7.5 10.5a3.1 3.1 0 0 1 3-3"/></>,
  diamond: <><path d="m2 10 5-6h10l5 6-10 11zM2 10h20M12 4l-4 6 4 11 4-11z"/></>,
  user: <><circle cx="12" cy="8" r="4.25"/><path d="M4.3 20.5c0-7.5 15.4-7.5 15.4 0z"/></>,
  friends: <><circle cx="9" cy="8" r="3.6"/><path d="M2 20c0-7 14-7 14 0zm13-15a3.3 3.3 0 0 1 0 6.5m3 3.5q4 .7 4 5h-3"/></>,
  bag: <><path d="M4.7 7h14.6l1.5 12q.2 2-2 2H5.2q-2.2 0-2-2zM8 9V6a4 4 0 0 1 8 0v3"/><path d="m12 11 1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" fill="currentColor" stroke="none"/></>,
  gift: <path d="M3 8h18v4H3zm1.5 4v9h15v-9M12 8v13M12 8C8 8 4 7 5 4c1-3 6-1 7 4Zm0 0c4 0 8-1 7-4-1-3-6-1-7 4Z"/>,
  spark: <path d="M9.5 4.5q1 7.5 7.5 8.5-6.5 1-7.5 8.5Q8.5 14 2 13q6.5-1 7.5-8.5ZM18 2v7m-3.5-3.5h7M19 16v5m-2.5-2.5h5"/>,
  heart: <path d="M12 21C9.4 18.5 2.2 14 2.2 8.2A5.2 5.2 0 0 1 12 5.7a5.2 5.2 0 0 1 9.8 2.5C21.8 14 14.6 18.5 12 21Z"/>,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6"/>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  check: <path d="m4 12 5 5L20 6"/>,
  plus: <path d="M5 12h14M12 5v14"/>,
  crown: <path d="M4.5 16 2 6l6 4 4-7 4 7 6-4-2.5 10zM5 20h14"/>,
  winter: <path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4M21 14l-4 1 1 4M6 19l1-4-4-1M18 5l-1 4 4 1"/>,
  top: <path d="M8.5 3a3.5 3.5 0 0 0 7 0l6.5 4-2.5 5L17 10.5V21H7V10.5L4.5 12 2 7Z"/>,
  bottom: <path d="M6 3h12l2 18h-6l-2-11-2 11H4zM6 6h12m-6-3v4"/>,
  shoes: <path d="M3 8q5 3 8-2l5 6 4 1q2 .5 2 3v2H2v-6ZM2 15h20m-10-7-2 2m4 0-2 2"/>,
  outerwear: <path d="M9 3h6l4 4 2 10-3 1-2-6 1 9H7l1-9-2 6-3-1L5 7zm0 0 3 6 3-6m-3 6v12"/>,
  suit: <path d="M9 3 4 6 3 20h8l1-3 1 3h8L20 6l-5-3-3 10zm0 0L7 9l5 5 5-5-2-6m-3 11v3"/>,
  dress: <path d="M8 3v4l2 4q-5 5-6 9 8 3 16 0-1-4-6-9l2-4V3M8 6q4 2 8 0m-6 5h4"/>,
  all: <path d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z"/>,
  medal: <><circle cx="12" cy="9" r="6"/><path d="m8 14-2 8 6-3 6 3-2-8M12 7v4m-2-2h4"/></>,
  history: <path d="M3 4v6h6M3 10a9 9 0 1 1 1 7m8-10v5l3 2"/>,
  layers: <path d="m2 8 10-5 10 5-10 5zm1 5 9 4.5 9-4.5M3 17l9 4.5 9-4.5"/>,
  idea: <path d="M9 18c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9zm1 3h4m-2-3v-6l-2-2m2 2 2-2"/>,
  admin: <path d="M12 2q4 3 8 3v6q0 7-8 11-8-4-8-11V5q4 0 8-3ZM8 12l3 3 5-6"/>,
  ticket: <path d="M2 6h20v4a2 2 0 0 0 0 4v4H2v-4a2 2 0 0 0 0-4zm13 0v2m0 3v2m0 3v2"/>,
  fir: <path d="m12 2-6 8h3l-5 5h4l-5 5h18l-5-5h4l-5-5h3zM12 20v2"/>
}

export default function StudioIcon({ name, size=22, filled=false }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
    fill={filled?'currentColor':'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {shapes[name]}
  </svg>
}
