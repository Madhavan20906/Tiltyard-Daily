import { useState, useCallback } from 'react';
import { TUTORIAL_LESSONS } from '../../shared/tutorial.ts';
import { decodePuzzle } from '../../shared/engine.ts';
import { Play } from './Play.tsx';

type TutorialProps = {
  onDone: () => void;
  onSkip: () => void;
};

export function Tutorial({ onDone, onSkip }: TutorialProps) {
  const [lessonIdx, setLessonIdx] = useState(0);
  const [doneText, setDoneText] = useState<string | null>(null);

  const lesson = TUTORIAL_LESSONS[lessonIdx]!;
  const puzzle = decodePuzzle(lesson.code);
  const total = TUTORIAL_LESSONS.length;

  const handleComplete = useCallback(() => {
    setDoneText(lesson.doneText);
    setTimeout(() => {
      setDoneText(null);
      if (lessonIdx + 1 < TUTORIAL_LESSONS.length) {
        setLessonIdx(i => i + 1);
      } else {
        onDone();
      }
    }, 1800);
  }, [lessonIdx, lesson.doneText, onDone]);

  return (
    <div style={{ position: 'relative', height: '100dvh' }}>
      {/* Skip button — ghost style, top-right */}
      <div style={{ position: 'absolute', top: 10, right: 12, zIndex: 60 }}>
        <button onClick={onSkip} className="btn btn-ghost" style={{
          fontSize: 12, padding: '0 14px', minHeight: 34, borderColor: 'rgba(244,235,217,0.12)',
        }}>
          Skip
        </button>
      </div>

      {/* Walnut instruction card */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, zIndex: 30,
        padding: '10px 16px 0',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
      }}>
        <div style={{
          width: '100%', maxWidth: 380,
          borderRadius: 'var(--r-btn)',
          background: 'linear-gradient(175deg, var(--walnut-500) 0%, var(--walnut-700) 55%, var(--walnut-900) 100%)',
          boxShadow: 'var(--e-2), inset 0 1px 0 rgba(255,236,200,0.18), inset 0 0 0 1px rgba(201,151,63,0.28)',
          padding: '12px 16px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
        }}>
          {/* Badge: step number */}
          <span style={{
            display: 'inline-flex', alignItems: 'center',
            padding: '2px 10px', borderRadius: 'var(--r-pill)',
            background: 'rgba(201,151,63,0.15)', border: '1px solid rgba(201,151,63,0.3)',
            fontSize: 11, fontWeight: 700, letterSpacing: '0.06em',
            color: 'var(--brass-500)',
          }}>
            {lessonIdx + 1} of {total}
          </span>

          {/* Hint text */}
          <div style={{
            fontSize: 15, fontWeight: 600, lineHeight: 1.45,
            color: 'var(--brass-100)', textAlign: 'center',
            textShadow: '0 -1px 0 rgba(20,10,4,0.6)',
          }}>
            {lesson.hint}
            {lesson.ghostDirs && (
              <span style={{ marginLeft: 8, fontSize: 20, verticalAlign: 'middle' }}
                className={lesson.ghostDirs.includes('R') ? 'ghost-swipe-r' : 'ghost-swipe-u'}>
                &rarr;
              </span>
            )}
          </div>

          {/* Progress dots */}
          <div style={{ display: 'flex', gap: 6 }}>
            {Array.from({ length: total }).map((_, i) => (
              <span key={i} style={{
                display: 'block', width: 8, height: 8, borderRadius: 2,
                background: i < lessonIdx ? 'var(--brass-500)'
                  : i === lessonIdx ? 'var(--brass-300)'
                  : 'rgba(255,255,255,0.15)',
                transition: 'background 200ms',
              }} />
            ))}
          </div>
        </div>
      </div>

      {/* Play screen */}
      <Play
        puzzle={puzzle}
        par={lesson.par}
        title={`Tutorial ${lessonIdx + 1}`}
        onComplete={handleComplete}
        onBack={onSkip}
      />

      {/* Done overlay — felt bg with brass-stamped message */}
      {doneText && (
        <div className="overlay-in" style={{
          position: 'absolute', inset: 0, zIndex: 50,
          background: 'rgba(11,28,20,0.9)',
          backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 24,
        }}>
          <div className="score-reveal" style={{
            fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700,
            color: 'var(--brass-300)', textAlign: 'center',
            textShadow: '0 2px 8px rgba(201,151,63,0.3)',
          }}>
            {doneText}
          </div>
        </div>
      )}
    </div>
  );
}
