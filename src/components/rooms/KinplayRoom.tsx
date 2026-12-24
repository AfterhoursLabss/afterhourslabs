"use client";

import { m } from "framer-motion";
import { useEffect, useState } from "react";
import { reply, winner, type Cell } from "@/lib/xo";
import { RoomShell } from "./RoomShell";

const EMPTY: Cell[] = Array(9).fill(null);

export function KinplayRoom() {
  const [board, setBoard] = useState(EMPTY);
  const [turn, setTurn] = useState<"you" | "us">("you");
  const won = winner(board);
  const over = Boolean(won) || board.every(Boolean);

  useEffect(() => {
    if (turn !== "us" || over) return;
    const t = setTimeout(() => {
      const at = reply(board);
      setBoard(board.map((c, i) => (i === at ? "us" : c)));
      setTurn("you");
    }, 480);
    return () => clearTimeout(t);
  }, [turn, over, board]);

  function play(i: number) {
    if (over || turn !== "you" || board[i]) return;
    setBoard(board.map((c, j) => (j === i ? "you" : c)));
    setTurn("us");
  }

  function again() {
    setBoard(EMPTY);
    setTurn("you");
  }

  let status = turn === "you" ? "Your move. Three in a row wins." : "Thinking…";
  if (won) status = won.who === "you" ? "You win. Beginner’s luck?" : "We win. Best of three?";
  else if (over) status = "A draw. Fair enough.";

  return (
    <RoomShell app="kinplay">
      <div className="xo" role="group" aria-label="Three in a row">
        {board.map((c, i) => (
          <button
            key={i}
            onClick={() => play(i)}
            aria-label={`Square ${i + 1}, ${c === "you" ? "yours" : c === "us" ? "ours" : "empty"}`}
          >
            {c ? (
              <m.i
                className={c}
                initial={{ scale: 0 }}
                animate={{ scale: won && !won.line.includes(i) ? 0.62 : 1 }}
                transition={{ type: "spring", stiffness: 480, damping: 20 }}
              />
            ) : null}
          </button>
        ))}
      </div>
      <p className="hint" aria-live="polite">
        {status} {over ? <button onClick={again}>Play again</button> : null}
      </p>
    </RoomShell>
  );
}
