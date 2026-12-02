import React from 'react';

export default function NewYearFortune({ onClose }) {
  return (
    <div className="fixed inset-0 z-[9999] bg-red-500 flex items-center justify-center" onClick={onClose}>
      <div className="bg-white p-10 rounded-xl">
        <h1 className="text-black text-2xl font-bold">МОДАЛКА РАБОТАЕТ!</h1>
        <button onClick={onClose} className="mt-4 bg-black text-white px-4 py-2">Закрыть</button>
      </div>
    </div>
  );
}
