export type TutorialLesson = {
  code: string;
  par: number;
  hint: string;
  doneText: string;
  ghostDirs?: string; // animated hint dirs e.g. "RU"
};

export const TUTORIAL_LESSONS: TutorialLesson[] = [
  {
    code: '5x5|.........a...............|0:20',
    par: 2,
    hint: 'Swipe to tilt the board. Get the marble into its hole.',
    doneText: 'Plop. That\'s the whole idea.',
    ghostDirs: 'RU',
  },
  {
    code: '5x5|...#........#x..#...a...b|0:11,1:0',
    par: 3,
    hint: 'Every marble rolls at once. Avoid the black pit.',
    doneText: 'You\'re ready for today\'s board.',
  },
];
