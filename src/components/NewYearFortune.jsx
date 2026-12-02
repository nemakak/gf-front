import React, { useState, useRef } from 'react';

const FORTUNES = [
  "В 2027 году вас ждут невероятные образы в стиле оверсайз и уютные свитера крупной вязки. Комфорт — ваш новый тренд!",
  "Стиль 2027 — это эклектика. Смело сочетайте несочетаемое: спортивные штаны с классическим пальто и кроссовки с вечерним платьем.",
  "В 2027 году вы найдете идеальные джинсы. Они будут сидеть как влитые, и вы будете носить их каждый день.",
  "Ваш цвет 2027 года — глубокий изумрудный. Он принесет удачу и привлечет взгляды. Купите вещь этого оттенка!",
  "2027 год подарит вам любовь к винтажу. Загляните в магазины секонд-хенда — там вас ждет настоящая жемчужина гардероба.",
  "Ваш стиль в 2027 году — минимализм. Оставьте в шкафу только 10 идеально сидящих вещей, и вы почувствуете невероятную легкость.",
  "В 2027 году вы откроете для себя азиатских дизайнеров. Их смелые решения и необычные ткани станут вашей фишкой.",
  "Знак 2027 года советует вам добавить в гардероб больше аксессуаров. Шарфы, перчатки, сумки — именно они сделают ваш образ уникальным."
];

export default function NewYearFortune({ onClose }) {
  const [stage, setStage] = useState('cookie'); // cookie | loading | result
  const [fortune, setFortune] = useState('');
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef(null);

  const openCookie = () => {
    setStage('loading');
    setTimeout(() => {
      const random = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
      setFortune(random);
      setStage('result');
    }, 1500); 
  };

  const shareFortune = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // Фон (темно-зеленый новогодний)
    const grad = ctx.createLinearGradient(0, 0, 0, 500);
    grad.addColorStop(0, '#0A1C14');
    grad.addColorStop(1, '#050810');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 500, 500);

    // Снежинки
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for(let i=0; i<60; i++) {
      ctx.beginPath();
      ctx.arc(Math.random()*500, Math.random()*500, Math.random()*2, 0, Math.PI*2);
      ctx.fill();
    }

    // Красная рамка
    ctx.strokeStyle = '#E53935';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 460, 460);

    // Бежевая бумажка (крафт)
    ctx.fillStyle = '#F2E8D5';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 20;
    ctx.fillRect(40, 100, 420, 300);
    ctx.shadowBlur = 0; 

    // Текст
    ctx.fillStyle = '#1A1412';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Предсказание на 2027', 250, 160);

    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillStyle = '#3A2F2A';
    
    const words = fortune.split(' ');
    let line = '';
    let y = 220;
    const maxWidth = 360;
    const lineHeight = 28;

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && n > 0) {
        ctx.fillText(line, 250, y);
        line = words[n] + ' ';
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, 250, y);

    // Нижний текст
    ctx.font = '12px Montserrat, sans-serif';
    ctx.fillStyle = '#8A7F76';
    ctx.fillText('ГАРДЕРОБ · ИИ ПРИМЕРОЧНАЯ', 250, 470);

    // Сохранение картинки
    canvas.toBlob(async (blob) => {
      const file = new File([blob], 'fortune.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'Мое предсказание' }); } catch (e) {}
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'fortune.png';
        a.click();
        setCopied(true);
      }
    });
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-5 animate-fade-in" onClick={onClose}>
      <canvas ref={canvasRef} width={500} height={500} className="hidden" />
      
      <div className="relative w-full max-w-sm bg-[#0A1C14] border-2 border-[#E53935] rounded-3xl p-6 text-center shadow-[0_0_40px_rgba(229,57,53,0.3)] animate-scale-in" onClick={e => e.stopPropagation()}>
        
        <button onClick={onClose} className="absolute top-4 right-4 text-white/50 hover:text-white">✕</button>

        {stage === 'cookie' && (
          <div className="animate-fade-in">
            <div className="text-7xl mb-6 animate-bounce-in cursor-pointer select-none" onClick={openCookie}>
              🥠
            </div>
            <h2 className="text-xl font-bold text-[#4CAF50] mb-2 font-btn">Печенька с судьбой</h2>
            <p className="text-xs text-white/60 mb-6">Узнай, в чем ты будешь ходить в 2027 году</p>
            <button onClick={openCookie} className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#E53935] to-[#B71C1C] text-white font-bold font-btn uppercase text-sm active:scale-95 transition">
              Открыть печеньку
            </button>
          </div>
        )}

        {stage === 'loading' && (
          <div className="py-10">
            <div className="text-5xl mb-4 animate-pulse">✨</div>
            <div className="text-white/80 font-btn text-sm animate-pulse">Разворачиваем предсказание...</div>
          </div>
        )}

        {stage === 'result' && (
          <div className="animate-slide-up">
            <div className="bg-[#F2E8D5] text-[#1A1412] p-6 rounded-lg shadow-inner mb-6 relative overflow-hidden" style={{ backgroundImage: 'url("https://www.transparenttextures.com/patterns/cream-paper.png")' }}>
              <div className="text-[10px] uppercase tracking-widest text-[#E53935] mb-2 font-bold">Предсказание на 2027</div>
              <div className="font-serif italic text-lg leading-relaxed text-[#2A1F1A]">"{fortune}"</div>
            </div>
            
            <button onClick={shareFortune} className="w-full py-4 rounded-2xl bg-[#4CAF50] text-white font-bold font-btn uppercase text-sm active:scale-95 transition flex items-center justify-center gap-2 shadow-[0_4px_15px_rgba(76,175,80,0.4)]">
              📤 Поделиться картинкой
            </button>
            {copied && <div className="text-xs text-green-400 mt-2">Картинка сохранена!</div>}
          </div>
        )}
      </div>
    </div>
  );
}
