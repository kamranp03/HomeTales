import { z } from 'zod'
import {
  AnswerValue,
  AvatarId,
  FamilyName,
  Id,
  Language,
  MemberName,
  QuestionText,
  QuestionType,
  RoomCode,
  RoomStatus,
  StoryStatus,
  Year,
} from './models.ts'

const Token = z.string().min(1).max(256)

/** An S3 presigned POST, which lets S3 enforce the file type and size. */
export const PresignedUpload = z.object({
  url: z.string(),
  fields: z.record(z.string(), z.string()),
})
export type PresignedUpload = z.infer<typeof PresignedUpload>

export const AudioContentType = z.enum([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/ogg',
  'audio/wav',
])
export type AudioContentType = z.infer<typeof AudioContentType>

// POST /rooms
export const CreateRoomRequest = z.object({ familyName: FamilyName, language: Language })
export type CreateRoomRequest = z.infer<typeof CreateRoomRequest>
export const CreateRoomResponse = z.object({
  roomId: Id,
  hostToken: Token,
  inviteToken: Token,
  keepsakeToken: Token,
})
export type CreateRoomResponse = z.infer<typeof CreateRoomResponse>

// POST /rooms/:id/members
export const JoinRoomRequest = z.object({ name: MemberName, avatar: AvatarId })
export type JoinRoomRequest = z.infer<typeof JoinRoomRequest>
export const JoinRoomResponse = z.object({
  memberId: Id,
  memberToken: Token,
  promptText: z.string(),
})
export type JoinRoomResponse = z.infer<typeof JoinRoomResponse>

// POST /rooms/:id/stories
export const CreateStoryRequest = z.object({
  promptText: z.string().min(1).max(200),
  language: Language,
  year: Year.nullable(),
  audioType: AudioContentType,
  hasPhoto: z.boolean(),
})
export type CreateStoryRequest = z.infer<typeof CreateStoryRequest>
export const CreateStoryResponse = z.object({
  storyId: Id,
  audioUpload: PresignedUpload,
  photoUpload: PresignedUpload.nullable(),
})
export type CreateStoryResponse = z.infer<typeof CreateStoryResponse>

// GET /rooms/:id/stories/mine
/** What the storyteller sees on the approval page. They may see the answer: it is their story. */
export const OwnQuestion = z.object({
  id: Id,
  type: QuestionType,
  text: QuestionText,
  answer: AnswerValue,
  bluffDetail: z.string().nullable(),
  knownBy: z.array(Id),
  retriesLeft: z.number().int().nonnegative(),
})
export type OwnQuestion = z.infer<typeof OwnQuestion>
export const MyStoriesResponse = z.object({
  stories: z.array(
    z.object({
      id: Id,
      promptText: z.string(),
      status: StoryStatus,
      transcript: z.string().nullable(),
      year: Year.nullable(),
      question: OwnQuestion.nullable(),
    }),
  ),
  /** For "Who already knows this answer?" */
  members: z.array(z.object({ id: Id, name: MemberName })),
})
export type MyStoriesResponse = z.infer<typeof MyStoriesResponse>

// POST /rooms/:id/questions/:qid/approve
export const ApproveQuestionRequest = z.object({
  /** Missing when the storyteller changed nothing. */
  text: QuestionText.optional(),
  knownBy: z.array(Id),
})
export type ApproveQuestionRequest = z.infer<typeof ApproveQuestionRequest>

// GET /rooms/:id/host
export const HostRoomResponse = z.object({
  roomId: Id,
  familyName: FamilyName,
  status: RoomStatus,
  code: RoomCode.nullable(),
  members: z.array(z.object({ id: Id, name: MemberName, avatar: AvatarId })),
  stories: z.array(
    z.object({
      id: Id,
      memberId: Id,
      status: StoryStatus,
      photoUrl: z.string().nullable(),
      hasDepth: z.boolean(),
    }),
  ),
})
export type HostRoomResponse = z.infer<typeof HostRoomResponse>

// POST /rooms/:id/stories/:sid/depth
export const DepthUploadResponse = z.object({ upload: PresignedUpload })
export type DepthUploadResponse = z.infer<typeof DepthUploadResponse>

// POST /rooms/:id/open
export const OpenLobbyResponse = z.object({ code: RoomCode })
export type OpenLobbyResponse = z.infer<typeof OpenLobbyResponse>

// GET /codes/:code
export const CodeResponse = z.object({
  roomId: Id,
  familyName: FamilyName,
  freeMembers: z.array(z.object({ id: Id, name: MemberName, avatar: AvatarId })),
})
export type CodeResponse = z.infer<typeof CodeResponse>

// GET /keepsake/:token
export const KeepsakeResponse = z.object({
  familyName: FamilyName,
  members: z.array(
    z.object({ id: Id, name: MemberName, avatar: AvatarId, score: z.number().int() }),
  ),
  stories: z.array(
    z.object({
      id: Id,
      memberId: Id,
      promptText: z.string(),
      transcript: z.string(),
      year: Year.nullable(),
      audioUrl: z.string(),
      photoUrl: z.string().nullable(),
    }),
  ),
})
export type KeepsakeResponse = z.infer<typeof KeepsakeResponse>
