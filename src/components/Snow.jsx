import { useEffect, useRef } from 'react';

// ❄️ Снег — облегчённая версия.
// Что изменено, чтобы не лагало: убрали тяжёлое свечение (shadowBlur) на каждой снежинке,
// снежинка рисуется один раз заранее и просто копируется, на телефоне снежинок меньше,
// анимация ставится на паузу, когда приложение свёрнуто, и не включается, если у человека
// в настройках телефона отключены анимации.
export default function Snow() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    // заготовка снежинки с мягким свечением (рисуется один раз)
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 24;
    const sctx = sprite.getContext('2d');
    const g = sctx.createRadialGradient(12, 12, 0, 12, 12, 12);
    g.addColorStop(0, 'rgba(255,244,214,1)');
    g.addColorStop(0.35, 'rgba(255,244,214,0.8)');
    g.addColorStop(1, 'rgba(247,226,166,0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 24, 24);

    const count = w < 600 ? 35 : 70;
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      s: Math.random() * 7 + 4,      // размер
      d: Math.random() * 0.9 + 0.35, // скорость падения
      drift: Math.random() * 0.5 - 0.25,
      o: Math.random() * 0.5 + 0.3,
    }));

    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        ctx.globalAlpha = f.o;
        ctx.drawImage(sprite, f.x, f.y, f.s, f.s);
        f.y += f.d;
        f.x += f.drift;
        if (f.y > h) { f.y = -8; f.x = Math.random() * w; }
        if (f.x > w) f.x = 0;
        if (f.x < 0) f.x = w;
      }
      raf = requestAnimationFrame(draw);
    };
    const start = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onResize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };

    start();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return <canvas ref={canvasRef} style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }} />;
}
