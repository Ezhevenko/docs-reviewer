'use client';
import { useEffect, useState } from 'react';

export default function AdminPage() {
  const [prompt, setPrompt] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/prompt')
      .then(res => res.json())
      .then(data => setPrompt(data.prompt));
  }, []);

  const savePrompt = async () => {
    await fetch('/api/prompt', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    setMessage('Промпт сохранён');
  };

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-xl font-bold">Редактор промпта</h1>
      <textarea
        value={prompt}
        onChange={e => setPrompt(e.target.value)}
        className="border w-full h-64 p-2"
      />
      <button
        onClick={savePrompt}
        className="bg-blue-600 text-white px-4 py-2"
      >
        Сохранить
      </button>
      {message && <p>{message}</p>}
    </div>
  );
}
