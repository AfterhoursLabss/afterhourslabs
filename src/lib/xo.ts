export type Cell = "you" | "us" | null;

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function winner(b: Cell[]) {
  const line = LINES.find(([x, y, z]) => b[x] && b[x] === b[y] && b[x] === b[z]);
  return line ? { who: b[line[0]] as "you" | "us", line } : null;
}

/** Plays like a friend: takes a win, usually blocks one, otherwise goes where it likes. */
export function reply(b: Cell[], random = Math.random): number {
  const open = b.flatMap((c, i) => (c ? [] : [i]));
  const finishes = (who: Cell) => open.find((i) => winner(b.map((c, j) => (j === i ? who : c)))?.who === who);
  const win = finishes("us");
  if (win !== undefined) return win;
  const block = finishes("you");
  if (block !== undefined && random() < 0.75) return block;
  return open[Math.floor(random() * open.length)];
}
