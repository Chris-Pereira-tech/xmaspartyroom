export interface GameIdea {
  id: string;
  name: string;
  players: string;
  duration: string;
  rules: string;
}

export const CHRISTMAS_GAME_IDEAS: GameIdea[] = [
  {
    id: 'christmas-trivia',
    name: 'Holiday Movie & Carol Trivia',
    players: '3+ players',
    duration: '15 min',
    rules:
      'Take turns asking 10 rapid-fire Christmas movie, song, and tradition trivia questions. Award +2 pts per correct answer and +1 bonus point for singing the chorus!',
  },
  {
    id: 'ugly-sweater-runway',
    name: 'Ugly Sweater Runway',
    players: 'All guests',
    duration: '10 min',
    rules:
      'Everyone models their most festive, tacky, or cozy holiday outfit. Guests vote on Most Creative, Most Tinsel, and Best Commitment (+10 pts to category winners).',
  },
  {
    id: 'wrap-race',
    name: 'One-Handed Gift Wrap Race',
    players: '2–6 at a time',
    duration: '10 min',
    rules:
      'Pair up or go solo using only one hand each to wrap a mystery box neatly with tape and ribbon. Fastest tidy wrap wins +10 pts.',
  },
  {
    id: 'two-truths-holiday',
    name: 'Two Truths & a Holiday Lie',
    players: '3+ players',
    duration: '15 min',
    rules:
      'Each guest shares three Christmas memories or gift stories—two true and one made up. Guess the lie correctly for +3 pts; fool the whole room for +5 pts.',
  },
  {
    id: 'christmas-charades',
    name: 'Festive Charades',
    players: '4+ players',
    duration: '20 min',
    rules:
      'Act out holiday movies, carols, or winter activities (no speaking!) in 60 seconds. Both the actor and the person who guesses right earn +5 pts.',
  },
  {
    id: 'ornament-spoon-relay',
    name: 'Ornament Spoon Balance',
    players: '2+ players',
    duration: '10 min',
    rules:
      'Carry a plastic bauble on a spoon across the room and back without dropping it. Finish without a drop for +5 pts; fastest time takes +10 pts.',
  },
  {
    id: 'guess-the-carol',
    name: 'Name That Tune in 3 Seconds',
    players: 'All guests',
    duration: '15 min',
    rules:
      'Play the first 3 seconds of a classic or pop holiday song. First guest to shout the exact title gets +3 pts (bonus +2 pts for naming the artist).',
  },
  {
    id: 'candy-cane-hook',
    name: 'Candy Cane Hook Challenge',
    players: '2–4 at a time',
    duration: '10 min',
    rules:
      'Using only a candy cane held in your mouth (no hands!), hook as many candy canes from a bowl onto a plate in 60 seconds. +1 pt per candy cane!',
  },
  {
    id: 'snowball-cup-toss',
    name: 'Marshmallow Snowball Toss',
    players: '2+ players',
    duration: '10 min',
    rules:
      'Toss 10 mini marshmallows into festive cups worth 1, 3, or 5 points from behind the tape line. Total your cup score at the end of your round.',
  },
  {
    id: 'white-elephant-bingo',
    name: 'Holiday Buzzword Bingo',
    players: 'All guests',
    duration: 'Whole party',
    rules:
      'Pick 3 secret holiday words (e.g., "eggnog", "reindeer", "mistletoe"). Whenever another guest says one naturally, score +2 pts!',
  },
];
