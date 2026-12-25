"use client";

import { useState } from "react";
import { apps } from "@/content/studio";
import { Out } from "../../Out";

/** Name, address, and the fewest and most people who can play. */
const GAMES: [string, string, number, number][] = [
  ["Imposter", "imposter", 3, 12],
  ["UNO", "uno", 1, 10],
  ["Pass the Bomb", "pass-the-bomb", 2, 12],
  ["Ludo", "ludo", 1, 6],
  ["Poker", "poker", 1, 8],
  ["Trivia Trail", "trivia-trail", 1, 8],
  ["Bingo", "bingo", 1, 5],
  ["Chain Reaction", "chain-reaction", 1, 8],
  ["Fast Fingers", "fast-fingers", 2, 2],
  ["Snakes & Ladders", "snakes-and-ladders", 2, 4],
  ["Dots and Boxes", "dots-and-boxes", 1, 6],
  ["Page Wars", "page-wars", 1, 2],
  ["Hold or Roll", "hold-or-roll", 2, 4],
  ["Tile Tumble", "tile-tumble", 1, 4],
  ["Four in a Row", "four-in-a-row", 1, 2],
  ["Tic-Tac-Toe", "tic-tac-toe", 1, 2],
  ["Sudoku", "sudoku", 1, 1],
  ["Hangman", "hangman", 1, 1],
  ["Snake", "snake", 1, 1],
  ["2048", "2048", 1, 1],
  ["Block Puzzle", "block-puzzle", 1, 1],
  ["Maze Paint", "maze-paint", 1, 1],
  ["Slice the Fruit", "slice-the-fruit", 1, 1],
];
const MOST = 12;

export function Shelf() {
  const [people, setPeople] = useState(4);
  const fits = GAMES.filter(([, , a, b]) => people >= a && people <= b).length;
  return (
    <div className="shelf">
      <div className="people">
        <button onClick={() => setPeople(people - 1)} disabled={people === 1} aria-label="One fewer">
          −
        </button>
        <p aria-live="polite">
          <b>{people}</b>
          <span>
            {people === 1 ? "Just me" : "of us"}, {fits} {fits === 1 ? "game" : "games"}
          </span>
        </p>
        <button onClick={() => setPeople(people + 1)} disabled={people === MOST} aria-label="One more">
          +
        </button>
      </div>
      <div className="games">
        {GAMES.map(([name, slug, a, b]) => {
          const on = people >= a && people <= b;
          return (
            <Out key={slug} href={`${apps.kinplay.site}/play/${slug}`} data-on={on} inert={!on}>
              {name}
            </Out>
          );
        })}
      </div>
    </div>
  );
}
