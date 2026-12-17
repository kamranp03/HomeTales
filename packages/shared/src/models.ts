import { z } from 'zod'

export const MAX_MEMBERS = 8
export const MAX_ROUNDS = 8
export const MAX_AI_RETRIES = 2
export const QUESTION_SECONDS = 30

export const Id = z.string().min(1).max(64)
/** Milliseconds since 1970. */
const Timestamp = z.number().int().nonnegative()
/** Seconds since 1970, the unit DynamoDB TTL needs. */
const Ttl = z.number().int().positive()
const Hash = z.string().min(1)

export const Year = z.number().int().min(1900).max(2100)
export type Year = z.infer<typeof Year>

/** Transcribe language codes. */
export const Language = z.enum(['hi-IN', 'mr-IN', 'en-IN'])
export type Language = z.infer<typeof Language>

export const RoomStatus = z.enum(['collecting', 'lobby', 'question', 'reveal', 'finale'])
export type RoomStatus = z.infer<typeof RoomStatus>

export const StoryStatus = z.enum([
  'uploading',
  'transcribing',
  'writing',
  'needsApproval',
  'approved',
  'failed',
])
export type StoryStatus = z.infer<typeof StoryStatus>

export const QuestionType = z.enum(['whoSaid', 'guessYear', 'trueOrBluff'])
export type QuestionType = z.infer<typeof QuestionType>

export const QuestionStatus = z.enum(['draft', 'approved'])
export type QuestionStatus = z.infer<typeof QuestionStatus>

/** `whoSaid`: a member id. `guessYear`: a year. `trueOrBluff`: true when the story is fully true. */
export const AnswerValue = z.union([Id, z.number().int(), z.boolean()])
export type AnswerValue = z.infer<typeof AnswerValue>

export const RoomCode = z.string().regex(/^\d{4}$/)
export const FamilyName = z.string().trim().min(1).max(40)
export const MemberName = z.string().trim().min(1).max(24)
export const AvatarId = z.string().min(1).max(32)
export const QuestionText = z.string().trim().min(1).max(180)

// ---------------------------------------------------------------------------
// Records saved in DynamoDB (section 5). Server only: they hold answers and hashes.
// ---------------------------------------------------------------------------

export const Room = z.object({
  id: Id,
  familyName: FamilyName,
  language: Language,
  status: RoomStatus,
  code: RoomCode.nullable(),
  currentQuestionId: Id.nullable(),
  questionOrder: z.array(Id).max(MAX_ROUNDS),
  deadline: Timestamp.nullable(),
  /** Goes up by one on every transition; used for conditional writes. */
  version: z.number().int().nonnegative(),
  hostTokenHash: Hash,
  inviteTokenHash: Hash,
  keepsakeTokenHash: Hash,
})
export type Room = z.infer<typeof Room>

export const Member = z.object({
  id: Id,
  name: MemberName,
  avatar: AvatarId,
  score: z.number().int().nonnegative(),
  memberTokenHash: Hash,
})
export type Member = z.infer<typeof Member>

export const Story = z.object({
  id: Id,
  memberId: Id,
  promptText: z.string().min(1),
  audioKey: z.string().nullable(),
  photoKey: z.string().nullable(),
  depthKey: z.string().nullable(),
  year: Year.nullable(),
  language: Language,
  transcript: z.string().nullable(),
  status: StoryStatus,
})
export type Story = z.infer<typeof Story>

const questionBase = {
  id: Id,
  storyId: Id,
  tellerId: Id,
  text: QuestionText,
  sourceQuote: z.string(),
  knownBy: z.array(Id),
  status: QuestionStatus,
  aiRetries: z.number().int().min(0).max(MAX_AI_RETRIES),
}

export const Question = z.discriminatedUnion('type', [
  z.object({
    ...questionBase,
    type: z.literal('whoSaid'),
    /** Member ids to choose from. */
    options: z.array(Id).min(3).max(MAX_MEMBERS),
    answer: Id,
  }),
  z.object({ ...questionBase, type: z.literal('guessYear'), answer: Year }),
  z.object({
    ...questionBase,
    type: z.literal('trueOrBluff'),
    answer: z.boolean(),
    /** The made-up part; null when the story is fully true. */
    bluffDetail: z.string().nullable(),
  }),
])
export type Question = z.infer<typeof Question>

export const Answer = z.object({
  questionId: Id,
  memberId: Id,
  value: AnswerValue,
  answeredAt: Timestamp,
  /** Null until the reveal. */
  points: z.number().int().nonnegative().nullable(),
})
export type Answer = z.infer<typeof Answer>

export const ConnectionRole = z.enum(['host', 'viewer', 'player'])
export type ConnectionRole = z.infer<typeof ConnectionRole>

export const Connection = z.object({
  connectionId: z.string().min(1),
  roomId: Id,
  role: ConnectionRole,
  memberId: Id.nullable(),
  ttl: Ttl,
})
export type Connection = z.infer<typeof Connection>

export const CodeLookup = z.object({ code: RoomCode, roomId: Id, ttl: Ttl })
export type CodeLookup = z.infer<typeof CodeLookup>

// ---------------------------------------------------------------------------
// AI output (Phase 3). The real answer never comes from here.
// ---------------------------------------------------------------------------

export const DraftQuestion = z.object({
  type: QuestionType,
  /** In the room's language. */
  text: z.string().max(180),
  /** Copied exactly from the transcript. */
  sourceQuote: z.string(),
  /** The one false detail, if any. */
  bluffDetail: z.string().nullable(),
  answerIsTrue: z.boolean().nullable(),
})
export type DraftQuestion = z.infer<typeof DraftQuestion>

// ---------------------------------------------------------------------------
// Public state, sent to every screen. These are strict objects on purpose:
// parsing fails if an answer, tellerId or knownBy is ever added by mistake.
// ---------------------------------------------------------------------------

export const PublicMember = z.strictObject({
  id: Id,
  name: MemberName,
  avatar: AvatarId,
  score: z.number().int().nonnegative(),
  connected: z.boolean(),
  /** For the current question. Also true for a storyteller who tapped a button. */
  answered: z.boolean(),
})
export type PublicMember = z.infer<typeof PublicMember>

export const PublicQuestion = z.strictObject({
  /** Must be random: an id that contains a story or member id would give the answer away. */
  id: Id,
  type: QuestionType,
  text: QuestionText,
  /** Member ids for `whoSaid`, otherwise null. */
  options: z.array(Id).nullable(),
})
export type PublicQuestion = z.infer<typeof PublicQuestion>

export const PublicRoomState = z.strictObject({
  roomId: Id,
  familyName: FamilyName,
  language: Language,
  status: RoomStatus,
  code: RoomCode.nullable(),
  version: z.number().int().nonnegative(),
  members: z.array(PublicMember).max(MAX_MEMBERS),
  question: PublicQuestion.nullable(),
  /** 1-based; 0 before the first question. */
  round: z.number().int().min(0).max(MAX_ROUNDS),
  totalRounds: z.number().int().min(0).max(MAX_ROUNDS),
  deadline: Timestamp.nullable(),
  /** Server clock when this was sent, so the timer is right on a device with a wrong clock. */
  serverNow: Timestamp,
})
export type PublicRoomState = z.infer<typeof PublicRoomState>
