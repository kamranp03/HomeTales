import type { AnswerValue, Member, Question, Room, Story } from '../models.ts'

// The sample family from PLAN.md section 8. Invented people; the hashes are not real.

const ROOM_ID = 'deshmukh'

const member = (id: string, name: string, avatar: string): Member => ({
  id,
  name,
  avatar,
  score: 0,
  memberTokenHash: `fixture-${id}`,
})

const members: Member[] = [
  member('m-aaji', 'Aaji', 'rose'), // 74
  member('m-baba', 'Baba', 'teal'), // Suresh
  member('m-aai', 'Aai', 'amber'), // Meena
  member('m-rohan', 'Rohan', 'blue'), // 20
  member('m-priya', 'Priya', 'violet'), // in Bengaluru
]

const story = (
  id: string,
  memberId: string,
  promptText: string,
  transcript: string,
  year: number | null,
): Story => ({
  id,
  memberId,
  promptText,
  audioKey: `rooms/${ROOM_ID}/stories/${id}/audio.webm`,
  photoKey: `rooms/${ROOM_ID}/stories/${id}/photo.jpg`,
  depthKey: null,
  year,
  language: 'en-IN',
  transcript,
  status: 'approved',
})

const stories: Story[] = [
  story(
    's-rice-tin',
    'm-baba',
    'What did you once hide from everyone?',
    'My report card was terrible that year. I hid it in the rice tin. Nobody found it until the rice ran out.',
    null,
  ),
  story(
    's-first-tv',
    'm-aaji',
    'Which new thing changed life at home?',
    'The whole lane came to our house the day the first TV came home. We had to put the chairs outside.',
    1984,
  ),
  story(
    's-tea',
    'm-aai',
    'What went wrong at an important moment?',
    'The first time Baba came to our house, he spilled tea on my father. Everyone went quiet, and then my father laughed.',
    null,
  ),
]

const questions: Question[] = [
  {
    id: 'q-1',
    storyId: 's-rice-tin',
    tellerId: 'm-baba',
    type: 'whoSaid',
    text: '"I hid it in the rice tin."',
    options: members.map((m) => m.id),
    answer: 'm-baba',
    sourceQuote: 'I hid it in the rice tin.',
    knownBy: [],
    status: 'approved',
    aiRetries: 0,
  },
  {
    id: 'q-2',
    storyId: 's-first-tv',
    tellerId: 'm-aaji',
    type: 'guessYear',
    text: 'When did the first TV come home?',
    answer: 1984,
    sourceQuote: 'the day the first TV came home',
    knownBy: [],
    status: 'approved',
    aiRetries: 0,
  },
  {
    id: 'q-3',
    storyId: 's-tea',
    tellerId: 'm-aai',
    type: 'trueOrBluff',
    text: "Baba spilled tea on Aai's father, then sang a song to say sorry.",
    answer: false,
    bluffDetail: 'then sang a song to say sorry',
    sourceQuote: 'he spilled tea on my father',
    knownBy: ['m-baba'],
    status: 'approved',
    aiRetries: 0,
  },
]

const room: Room = {
  id: ROOM_ID,
  familyName: 'Deshmukh',
  language: 'en-IN',
  status: 'lobby',
  code: '4827',
  currentQuestionId: null,
  questionOrder: questions.map((q) => q.id),
  deadline: null,
  version: 0,
  hostTokenHash: 'fixture-host',
  inviteTokenHash: 'fixture-invite',
  keepsakeTokenHash: 'fixture-keepsake',
}

/** Question id -> member id -> answer. Storytellers and `knownBy` members are left out. */
const answers: Record<string, Record<string, AnswerValue>> = {
  'q-1': { 'm-aaji': 'm-baba', 'm-aai': 'm-baba', 'm-priya': 'm-baba', 'm-rohan': 'm-aaji' },
  'q-2': { 'm-aai': 1988, 'm-priya': 1984, 'm-baba': 1985, 'm-rohan': 1995 },
  'q-3': { 'm-aaji': false, 'm-priya': true, 'm-rohan': false },
}

/** Points per round, in question order. */
const expectedPoints: Record<string, [number, number, number]> = {
  'm-aaji': [100, 50, 100],
  'm-aai': [100, 60, 50],
  'm-priya': [100, 100, 0],
  'm-baba': [50, 90, 0],
  'm-rohan': [0, 0, 100],
}

const expectedTotals: Record<string, number> = {
  'm-aaji': 250,
  'm-aai': 210,
  'm-priya': 200,
  'm-baba': 140,
  'm-rohan': 100,
}

export const deshmukh = {
  room,
  members,
  stories,
  questions,
  answers,
  expectedPoints,
  expectedTotals,
}
