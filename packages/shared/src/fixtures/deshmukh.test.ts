import { describe, expect, it } from 'vitest'
import { Member, Question, Room, Story } from '../models.ts'
import { deshmukh } from './deshmukh.ts'

describe('Deshmukh fixture', () => {
  it('matches the models', () => {
    Room.parse(deshmukh.room)
    deshmukh.members.forEach((m) => Member.parse(m))
    deshmukh.stories.forEach((s) => Story.parse(s))
    deshmukh.questions.forEach((q) => Question.parse(q))
  })

  it('has questions that agree with their stories', () => {
    for (const q of deshmukh.questions) {
      const story = deshmukh.stories.find((s) => s.id === q.storyId)
      expect(story?.memberId).toBe(q.tellerId)
      expect(story?.transcript).toContain(q.sourceQuote)
      if (q.type === 'whoSaid') expect(q.answer).toBe(q.tellerId)
      if (q.type === 'guessYear') expect(q.answer).toBe(story?.year)
      if (q.type === 'trueOrBluff' && q.bluffDetail) {
        expect(q.text).toContain(q.bluffDetail)
        expect(story?.transcript).not.toContain(q.bluffDetail)
      }
    }
  })

  it('has an answer from exactly the members who play each round', () => {
    for (const q of deshmukh.questions) {
      const playing = deshmukh.members
        .map((m) => m.id)
        .filter((id) => id !== q.tellerId && !q.knownBy.includes(id))
      expect(Object.keys(deshmukh.answers[q.id] ?? {}).sort()).toEqual(playing.sort())
    }
  })

  it('has totals that add up', () => {
    for (const [id, points] of Object.entries(deshmukh.expectedPoints)) {
      expect(points.reduce((a, b) => a + b, 0)).toBe(deshmukh.expectedTotals[id])
    }
  })
})
