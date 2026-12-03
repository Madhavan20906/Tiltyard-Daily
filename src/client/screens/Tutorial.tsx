import { useState, useCallback } from 'react';
import { TUTORIAL_LESSONS } from '../../shared/tutorial.ts';
import { decodePuzzle } from '../../shared/engine.ts';
import { Play } from './Play.tsx';

const ARROWS: Record<string, string> = { R: '→', L: '←', U: '↑', D: '↓' };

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

  const firstDir = lesson.ghostDirs?.[0];
  const arrow = firstDir ? ARROWS[firstDir] : undefined;

  const banner = (
    <div style={{ padding: '8px 12px 0', display: 'flex', justifyContent: 'center' }}>
      <div role="status" style={{
        width: '100%', maxWidth: 420,
        borderRadius: 'var(--r-btn)',
        background: 'linear-gradient(175deg, var(--walnut-500) 0%, var(--walnut-700) 55%, var(--walnut-900) 100%)',
        boxShadow: 'var(--e-2), inset 0 1px 0 rgba(255,236,200,0.18), inset 0 0 0 1px rgba(201,151,63,0.28)',
        padding: '10px 12px 10px 16px',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              padding: '1px 9px', borderRadius: 'var(--r-pill)',
              background: 'rgba(201,151,63,0.15)', border: '1px solid rgba(201,151,63,0.3)',
              fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', color: 'var(--brass-300)',
            }}>
              Lesson {lessonIdx + 1} of {total}
            </span>
          </div>
          <div style={{
            fontSize: 15, fontWeight: 600, lineHeight: 1.4,
            color: 'var(--brass-100)', textShadow: '0 -1px 0 rgba(20,10,4,0.6)',
          }}>
            {lesson.hint}
            {arrow && '  '}
            {arrow && (
              <span aria-hidden="true" style={{ display: 'inline-block', fontSize: 18 }}
                className={firstDir === 'R' ? 'ghost-swipe-r' : 'ghost-swipe-u'}>
                {arrow}
              </span>
            )}
          </div>
        </div>
        <button onClick={onSkip} className="btn btn-ghost" style={{ fontSize: 13, padding: '0 14px', minHeight: 36, flexShrink: 0 }}>
          Skip
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ position: 'relative', height: '100dvh' }}>
      <Play
        key={lessonIdx}
        puzzle={puzzle}
        par={lesson.par}
        title="How to play"
        subtitle={`Lesson ${lessonIdx + 1}`}
        onComplete={handleComplete}
        onBack={onSkip}
        banner={banner}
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
