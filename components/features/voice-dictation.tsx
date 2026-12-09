/* File: components/features/voice-dictation.tsx | Turns browser speech recognition results into editable report text. */
'use client';

import { Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/core';

interface RecognitionResult {
  readonly isFinal: boolean;
  readonly 0?: { readonly transcript: string };
}

interface Recognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: { resultIndex: number; results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechBrowser = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

function recognizer() {
  const browser = window as SpeechBrowser;
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

const errorMessages: Record<string, string> = {
  'not-allowed': 'Microphone permission was denied. You can still type your description.',
  'service-not-allowed': 'This browser blocked voice dictation. You can still type your description.',
  'audio-capture': 'No microphone was available. Check your device or type your description.',
  'no-speech': 'No speech was heard. Try again or type your description.',
  'network': 'The speech recognition service could not connect. You can still type.',
  'language-not-supported': 'This browser does not support South African English dictation. You can still type.',
};

export function VoiceDictation({ disabled = false, onTranscript }: {
  disabled?: boolean;
  onTranscript: (text: string) => void;
}) {
  const active = useRef<Recognition | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [phase, setPhase] = useState<'idle' | 'starting' | 'listening' | 'stopping'>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setSupported(Boolean(recognizer()));
    return () => {
      if (!active.current) return;
      const session = active.current;
      active.current = null;
      session.onstart = session.onresult = session.onerror = session.onend = null;
      session.abort();
    };
  }, []);

  function start() {
    const SpeechRecognition = recognizer();
    if (!SpeechRecognition || active.current) return;

    const session = new SpeechRecognition();
    active.current = session;
    session.lang = 'en-ZA';
    session.continuous = false;
    session.interimResults = false;
    let heardSpeech = false;
    let failed = false;

    session.onstart = () => {
      setPhase('listening');
      setMessage('Listening. Speak normally, then select Stop dictation.');
    };
    session.onresult = ({ resultIndex, results }) => {
      const text = Array.from(results).slice(resultIndex)
        .filter(result => result.isFinal)
        .map(result => result[0]?.transcript.trim() ?? '')
        .filter(Boolean)
        .join(' ');
      if (!text) return;
      heardSpeech = true;
      onTranscript(text);
      setMessage('Transcript added. Review it before you suggest topics.');
    };
    session.onerror = ({ error }) => {
      failed = true;
      setMessage(errorMessages[error] ?? 'Voice dictation stopped. You can still type your description.');
    };
    session.onend = () => {
      active.current = null;
      setPhase('idle');
      if (!failed) setMessage(heardSpeech
        ? 'Transcript added. Review it before you suggest topics.'
        : 'No transcript was received. Try again or type your description.');
    };

    try {
      setPhase('starting');
      setMessage('Waiting for the microphone.');
      session.start();
    } catch {
      active.current = null;
      setPhase('idle');
      setMessage('The microphone could not start. You can still type your description.');
    }
  }

  function stop() {
    if (!active.current) return;
    setPhase('stopping');
    setMessage('Finishing the transcript.');
    try {
      active.current.stop();
    } catch {
      const session = active.current;
      active.current = null;
      session.onstart = session.onresult = session.onerror = session.onend = null;
      session.abort();
      setPhase('idle');
      setMessage('Dictation cancelled. You can still type your description.');
    }
  }

  const listening = phase !== 'idle';

  return <div className="stack">
    {supported && <div className="actions">
      <Button type="button" variant="outline" aria-describedby="voice-privacy"
        disabled={listening ? phase === 'stopping' : disabled}
        onClick={listening ? stop : start}>
        {listening ? <Square size={16} aria-hidden="true"/> : <Mic size={16} aria-hidden="true"/>}
        {listening ? 'Stop dictation' : 'Dictate your concern'}
      </Button>
    </div>}
    <p id="voice-privacy" className="muted">
      {supported === false
        ? 'Voice dictation is unavailable in this browser. Type your description below.'
        : 'Use fictional details only. Your browser may process speech online. Tharollo AI uses the resulting text and does not save an audio recording.'}
    </p>
    <p role="status" className="muted" hidden={!message}>{message}</p>
  </div>;
}
