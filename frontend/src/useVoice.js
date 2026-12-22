import { useEffect, useRef, useState } from 'react';

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;

// Hindi voice input and output using the browser's Web Speech API (no API key).
export function useHindiVoice(onText) {
  const [listening, setListening] = useState(false);
  const rec = useRef(null);

  useEffect(() => {
    synth?.getVoices(); // voices load asynchronously
    return () => { rec.current?.abort(); synth?.cancel(); };
  }, []);

  const stopSpeaking = () => synth?.cancel();

  const speak = (text) => {
    if (!synth) return;
    synth.cancel();
    const clean = text.replace(/https?:\/\/\S+/g, '').replace(/[*#_`•]/g, ' ');
    const voice = synth.getVoices().find((v) => v.lang.replace('_', '-') === 'hi-IN');
    // Short pieces, because some browsers cut off long speech.
    clean.split(/(?<=[।?!\n])|(?<=\.\s)/).filter((p) => p.trim()).forEach((part) => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = 'hi-IN';
      if (voice) u.voice = voice;
      synth.speak(u);
    });
  };

  const toggle = () => {
    if (listening) { rec.current?.stop(); return; }
    stopSpeaking();
    const r = new Recognition();
    r.lang = 'hi-IN';
    r.onresult = (e) => onText(e.results[0][0].transcript);
    r.onerror = (e) => { if (e.error === 'not-allowed') alert('कृपया माइक की अनुमति दें।'); };
    r.onend = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
  };

  return { supported: Boolean(Recognition), listening, toggle, speak, stopSpeaking };
}
