import { describe, expect, it } from 'vitest'
import { deshmukh } from './fixtures/deshmukh.ts'
import { ClientMessage, ServerMessage } from './messages.ts'
import type { PublicRoomState } from './models.ts'

const room: PublicRoomState = {
  roomId: deshmukh.room.id,
  familyName: deshmukh.room.familyName,
  language: deshmukh.room.language,
  status: 'question',
  code: deshmukh.room.code,
  version: 1,
  members: deshmukh.members.map(({ id, name, avatar, score }) => ({
    id,
    name,
    avatar,
    score,
    connected: true,
    answered: false,
  })),
  question: {
    id: 'q-2',
    type: 'guessYear',
    text: 'When did the first TV come home?',
    options: null,
  },
  round: 2,
  totalRounds: 3,
  deadline: 1_000_000,
  serverNow: 970_000,
}

describe('ServerMessage', () => {
  it('accepts a clean snapshot', () => {
    expect(ServerMessage.parse({ type: 'state', room })).toEqual({ type: 'state', room })
  })

  it.each([
    ['answer', 1984],
    ['tellerId', 'm-aaji'],
    ['knownBy', []],
    ['audioUrl', 'https://example.com/a'],
  ])('rejects a snapshot whose question leaks %s', (key, value) => {
    const leaky = { ...room, question: { ...room.question, [key]: value } }
    expect(ServerMessage.safeParse({ type: 'state', room: leaky }).success).toBe(false)
  })

  it('rejects a snapshot that leaks at the top level', () => {
    const leaky = { ...room, tellerId: 'm-aaji' }
    expect(ServerMessage.safeParse({ type: 'state', room: leaky }).success).toBe(false)
  })
})

describe('ClientMessage', () => {
  it.each(['m-baba', 1984, false])('accepts %s as an answer', (value) => {
    const message = { type: 'player:answer', questionId: 'q-1', value }
    expect(ClientMessage.parse(message)).toEqual(message)
  })

  it('rejects unknown types, bad codes and unknown emoji', () => {
    for (const bad of [
      { type: 'host:win' },
      { type: 'hello', role: 'player', code: '48271' },
      { type: 'player:react', emoji: 'angry' },
    ]) {
      expect(ClientMessage.safeParse(bad).success).toBe(false)
    }
  })
})
