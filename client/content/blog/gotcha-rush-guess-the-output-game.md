---
title: "Gotcha Rush: a guess the output game for coders"
description: How to play Gotcha Rush, a free guess the output game. Read a short JavaScript, Python or SQL snippet and pick what it prints from four options.
author: Abdullah
date: 2026-10-09
tags: [games, javascript, python, multiplayer]
home: /games/gotcha-rush
targetQuery: guess the output game
image: /blog/covers/gotcha-rush-guess-the-output-game.webp
imageAlt: "The Gotcha Rush home screen with a language picker and buttons for Quick Match, Solo Rush and Play with friends"
---

Gotcha Rush is a guess the output game: you read a short piece of JavaScript, Python or SQL code and pick what it prints from four options, while up to four other players try to beat you to it. To start, pick a language on the game's home screen (JavaScript, Python, SQL or All). Then press **Quick Match** to play a ranked room, **Solo Rush** to play alone, **Daily Five** for the five puzzles of the day, or **Play with friends** to make a private room. A room is one shared game that several players join.

## How one round works

Every round has the same four steps. They are printed on the game itself.

1. **Read the snippet.** Everyone in the room sees the same few lines of code.
2. **Pick what it prints.** You see four options, A to D. One is the real output. The other three are mistakes people often make.
3. **Locked in.** Your first pick is final. Tap an option, or press A, B, C or D on your keyboard. The sooner you pick, the more you can score.
4. **Watch it run.** The real output prints line by line next to the option you picked. If you were wrong, you see exactly which lines were different.

You have forty seconds per round. After the answer is shown, a **Why** box explains the trick behind the snippet. So a wrong answer still teaches you something. Press **Next round** when you are ready. In a match, the next round starts once everyone has pressed it, or after a few seconds.

A public match has 8 rounds. Every puzzle has a difficulty from 1 (easy) to 5 (hardest). The puzzles get harder as the match goes on. The first rounds use easy snippets (difficulty 1 to 2), and the last ones use medium to hardest (3 to 5).



![Architectural Blueprint and Learning Stages for Gotcha Rush: a guess the output game for coders — Cortexis Roadmap Diagram](/blog/diagrams/gotcha-rush-guess-the-output-game-architecture.webp)
*Figure 1: Complete step-by-step architectural workflow and technical execution stages for Gotcha Rush: a guess the output game for coders.*

## How your answer is checked

Only one of the four options is right, and everyone in the room gets the same four. The wrong ones can look very close to the real output, so check these before you pick:

- **Capital letters.** Python prints `True`. JavaScript prints `true`.
- **The number of lines.** One option may have a line too many or too few.
- **The order.** Some options have the right lines in the wrong order.

## Two real puzzles from the game

These come from the game's set of puzzles. They look almost the same, but the two languages give different answers. Try them before you read the output.

### Chained comparisons in JavaScript

```js
console.log(1 < 2 < 3);
console.log(3 > 2 > 1);
```

**Output:**

```
true
false
```

JavaScript works out comparisons from left to right per the [ECMAScript Relational Operators specification](https://tc39.es/ecma262/#sec-relational-operators). Each step gives a boolean, which is `true` or `false`. `1 < 2` is `true`, and `true < 3` becomes `1 < 3`, which is `true`. But `3 > 2` is `true`, and `true > 1` becomes `1 > 1`, which is `false`.

### Chained comparisons in Python

```python
print(1 < 2 < 3, 1 < 3 > 2, 1 == 1 in [1], "a" < "b" < "B")
```

**Output:**

```
True True True False
```

Python reads `a < b < c` as `a < b and b < c`, as defined in the [Python Language Reference on comparisons](https://docs.python.org/3/reference/expressions.html#comparisons). That is why `1 < 3 > 2` is `True` here. The same chaining works with `in`, so `1 == 1 in [1]` means `1 == 1 and 1 in [1]`. The last one is `False` because capital letters sort before small letters, so `"b" < "B"` is false.

Every output in the game came from really running the code, not from typing it by hand. The game has 213 puzzles: 92 in JavaScript, 91 in Python and 30 in SQL. Want more practice first? Read our [JavaScript output questions](/blog/javascript-output-questions) and [Python output questions](/blog/python-output-questions). Each has 10 snippets and full explanations.

## How points are scored

Your points for a round come from a few pieces.

- **Base points.** A correct answer is worth 80 points plus 60 for each difficulty level. That makes 140 to 380.
- **Speed bonus.** Lock in early and you get up to 50% more on top of the base.
- **First in the room.** The first player with a correct answer gets 60 extra points.
- **Combo.** A combo is a run of correct rounds in a row. Each one adds 15% to your next correct answer. After 5 in a row you reach the limit of 1.75 times. The combo multiplies your base and speed points, but not the 60 points for being first.
- **Wrong answers.** A wrong pick scores nothing and resets your combo.

### The lifeline

Stuck? Press the **Lifeline** button. It takes away two wrong options, so you choose between two. The catch is that your points for that round are cut in half. It is a good way to keep a combo alive on a hard puzzle.

## Quick Match, Solo Rush and private rooms

| Mode | Players | Format | Time per Round | Ranked Points |
| --- | --- | --- | --- | --- |
| **Quick Match** | Up to 5 (bots fill) | 8 progressive rounds | 40 seconds | Yes (adds to leaderboards) |
| **Solo Rush** | 1 (solo survival) | Unlimited rounds (3 lives) | 40s down to 14s | Yes (Rush runs board) |
| **Daily Five** | 1 (same five for everyone) | 5 rounds, once a day | 40 seconds | Yes (Daily Five board) |
| **Play with Friends** | Host + invitees (code/link) | Custom (5, 8, 10, 12 rounds) | 40 seconds | No (friendly stats only) |

### Quick Match

Quick Match puts you in a public room of up to five players. The lobby is the waiting screen before a match. If not enough people join, it waits about 12 seconds. Then bots (computer players) join so there are at least four players in the room. Bots take a believable amount of time to answer and make more mistakes on harder puzzles.

### Solo Rush

Solo Rush is a single player mode with three lives and no fixed number of rounds. Any round you get wrong or miss costs a life. The clock starts at forty seconds and gets 2 seconds shorter each round, down to 14 seconds. The puzzles also get harder as you go. Your run ends when you lose your third life. Your best run can go on the Rush ranking board, which is explained below.

### Daily Five

Everyone in the world gets the same five puzzles, once a day. They go from easy to hard and mix the three languages. There are no lives, so you always see all five. At the end you can share your result as a row of coloured squares, which does not give the answers away. A new set starts at midnight UTC.

### The ones you missed

When you get a puzzle wrong in any mode, it goes on your personal list. Open it from the home screen to try those puzzles again. Get one right and it leaves the list. This mode gives no points.

### Play with friends

Make a private room and share the room code. As the host, you pick the language and the number of rounds (5, 8, 10 or 12). You can also choose whether bots join to make at least four players. The room has chat, just like Quick Match rooms do. Private games are friendlies. They do not give ranked points. But they still keep a head to head record against each player and keep your daily streak going.

## Rankings, levels and achievements

Only players signed in with a Cortexis account are ranked. If you play as a guest, your scores stay on your device and are not ranked.

After a ranked match, your score turns into ranked points. You get a tenth of your match score, plus a bonus for your place. That is 200 for first, 120 for second, 80 for third and 40 for everyone else. Getting every round right adds 150 more.

Rankings are shown on boards, which are lists of the top players. There are boards for points, the Daily Five, Rush runs, accuracy, puzzles solved, combos, wins and streaks. You can see each board for the whole world or just your country.

Some other things that build up as you play:

- **Daily streak.** Finish a game on back to back days and each day adds 5% to your points, up to 50%. Miss a day and it starts again. Days are counted in UTC time, so the day may change at a different hour where you live.
- **Levels and titles.** Points raise your level, and levels give titles. You start as a Script Kiddie and can climb through titles like Debugger, Type Coercer and Language Lawyer.
- **Achievements.** There are 27 to earn.

## Tips for your first match

- **Work it out first.** Decide what the code prints before you look at the options. The wrong ones are written to look right.
- **Compare the options.** Look for the one place where they differ. That is usually the trick in the snippet.
- **Do not rush the hard ones.** Being first gives you 60 points, but a wrong answer earns nothing and resets your combo.

When you want a break from code puzzles, try a live typing race in [TypeDash](/games/typedash) or a drafting game in [PickParty](/games/pickparty). All our games are on the [free games page](/games), and if you want to learn JavaScript or Python properly, start with our [free courses](/courses).

## Frequently Asked Questions (FAQ)

### What is a guess the output game?
It is a game where you see a short piece of code and have to say exactly what it prints. Gotcha Rush makes it a live race. Everyone gets the same snippet and the same clock, and the fastest correct answer scores the most.

### Which languages does Gotcha Rush use?
JavaScript, Python and SQL. You can pick one of them or choose All to get a mix.

### How many people can play in one room?
Up to five players share a room. In Quick Match, bots join so there are at least four players if not enough people come. In a private room the host decides whether bots join.

### Do I need an account to play?
No. You can play as a guest. Guest scores stay on your device and are not ranked, so sign in with a Cortexis account if you want to appear on the rankings.

### Does the lifeline cost anything?
Yes. It takes away two wrong options, but it halves your points for that round.
