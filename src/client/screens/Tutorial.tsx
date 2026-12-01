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
      {/* Skip link */}
      <div style={{ position: 'absolute', top: 12, right: 16, zIndex: 60 }}>
        <button onClick={onSkip} style={{
          background: 'none', border: 'none', color: 'var(--muted)', fontSize: 13, cursor: 'pointer', padding: '4px 8px',
        }}>
          Skip tutorial
        </button>
      </div>

      {/* Hint text */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, zIndex: 30,
        padding: '48px 24px 12px',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
      }}>
        <div style={{
          background: 'rgba(23,53,40,0.9)', borderRadius: 10, padding: '10px 18px',
          fontSize: 14, color: 'var(--cream)', textAlign: 'center', maxWidth: 320,
          border: '1px solid rgba(217,164,65,0.3)',
        }}>
          {lesson.hint}
          {lesson.ghostDirs && (
            <span style={{ marginLeft: 8, fontSize: 20 }} className={lesson.ghostDirs.includes('R') ? 'ghost-swipe-r' : 'ghost-swipe-u'}>
              →
            </span>
          )}
        </div>
        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
          Tutorial {lessonIdx + 1} of {TUTORIAL_LESSONS.length}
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

      {/* Done overlay */}
      {doneText && (
        <div style={{
          position: 'absolute', inset: 0, background: 'rgba(15,36,27,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50,
          padding: 24,
        }}>
          <div style={{
            fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700,
            color: 'var(--brass)', textAlign: 'center',
          }}>
            {doneText}
          </div>
        </div>
      )}
    </div>
  );
}
