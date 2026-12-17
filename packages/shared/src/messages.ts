import { z } from 'zod'
import { AnswerValue, ConnectionRole, Id, PublicRoomState, RoomCode } from './models.ts'

/** Keep every message under this size. Send links, never audio or images. */
export const MAX_MESSAGE_BYTES = 32 * 1024

export const Emoji = z.enum(['laugh', 'clap', 'heart', 'wow'])
export type Emoji = z.infer<typeof Emoji>

// Client -> server

export const ClientMessage = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('hello'),
    role: ConnectionRole,
    roomId: Id.optional(),
    code: RoomCode.optional(),
    token: z.string().min(1).max(256).optional(),
    memberId: Id.optional(),
  }),
  z.object({ type: z.literal('host:start') }),
  z.object({ type: z.literal('host:closeQuestion'), questionId: Id }),
  z.object({ type: z.literal('host:next') }),
  z.object({ type: z.literal('player:answer'), questionId: Id, value: AnswerValue }),
  z.object({ type: z.literal('player:react'), emoji: Emoji }),
  z.object({ type: z.literal('ping') }),
])
export type ClientMessage = z.infer<typeof ClientMessage>

// Server -> client

export const RoundResult = z.object({
  memberId: Id,
  /** Null when there was no answer, or the member knew the story and did not play. */
  value: AnswerValue.nullable(),
  points: z.number().int().nonnegative(),
  /** Score after this round. */
  total: z.number().int().nonnegative(),
})
export type RoundResult = z.infer<typeof RoundResult>

export const ErrorCode = z.enum([
  'badMessage',
  'notAllowed',
  'roomNotFound',
  'nameTaken',
  'questionClosed',
  'alreadyAnswered',
  'tooFast',
  'serverError',
])
export type ErrorCode = z.infer<typeof ErrorCode>

export const ServerMessage = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('state'), room: PublicRoomState }),
  /** Sent only to the player it is about. */
  z.strictObject({
    type: z.literal('private'),
    youKnowThis: z.boolean(),
    yourAnswer: AnswerValue.optional(),
  }),
  z.strictObject({
    type: z.literal('reveal'),
    questionId: Id,
    answer: AnswerValue,
    tellerId: Id,
    results: z.array(RoundResult),
    audioUrl: z.string(),
    photoUrl: z.string().optional(),
    depthUrl: z.string().optional(),
  }),
  z.strictObject({ type: z.literal('reaction'), memberId: Id, emoji: Emoji }),
  z.strictObject({ type: z.literal('error'), code: ErrorCode, message: z.string() }),
  z.strictObject({ type: z.literal('pong') }),
])
export type ServerMessage = z.infer<typeof ServerMessage>
