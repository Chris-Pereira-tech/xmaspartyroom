export interface FeatureItem {
  id: 'secret-santa' | 'games-board' | 'party-details' | 'photo-album';
  title: string;
  description: string;
  badge: string;
  accentColor: string;
}

export const FEATURES: FeatureItem[] = [
  {
    id: 'secret-santa',
    title: 'Secret Santa',
    description:
      'Add your crew, set exclusions, shuffle digital chits, and reveal who you are gifting with a satisfying tear-open envelope.',
    badge: 'No peeking!',
    accentColor: '#fb7185',
  },
  {
    id: 'games-board',
    title: 'Games & Points Board',
    description:
      'Keep live scores across charades, carol trivia, and gift-wrap relays with festive team badges and confetti podiums.',
    badge: 'Live tally',
    accentColor: '#fbbf24',
  },
  {
    id: 'party-details',
    title: 'Party Details',
    description:
      'One tidy card for venue address, dress code, potluck sign-ups, and who has RSVP’d—no digging through group chats.',
    badge: 'RSVP hub',
    accentColor: '#34d399',
  },
  {
    id: 'photo-album',
    title: 'Shared Photo Album',
    description:
      'Everyone drops candid snaps and ugly-sweater portraits into one shared winter polaroid wall you can keep forever.',
    badge: 'Memories',
    accentColor: '#60a5fa',
  },
];
