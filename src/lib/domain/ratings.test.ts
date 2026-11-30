import { describe, expect, it } from 'vitest'
import { ratingCountText, ratingLabel, scoreText, starFillPercent } from './ratings'

describe('scoreText', () => {
  it('writes one decimal with a comma', () => {
    expect(scoreText(4.8)).toBe('4,8')
    expect(scoreText(4)).toBe('4,0')
  })
})

describe('ratingCountText', () => {
  it('uses the singular only for one', () => {
    expect(ratingCountText(1)).toBe('1 calificación')
    expect(ratingCountText(12)).toBe('12 calificaciones')
  })
})

describe('ratingLabel', () => {
  it('says the score out of five and, if given, how many ratings', () => {
    expect(ratingLabel(4.3, 12)).toBe('4,3 de 5 estrellas, 12 calificaciones')
    expect(ratingLabel(5)).toBe('5,0 de 5 estrellas')
  })
})

describe('starFillPercent', () => {
  it('maps the average to a share of the five stars', () => {
    expect(starFillPercent(5)).toBe(100)
    expect(starFillPercent(2.5)).toBe(50)
    expect(starFillPercent(0)).toBe(0)
  })

  it('clamps values out of range', () => {
    expect(starFillPercent(7)).toBe(100)
    expect(starFillPercent(-1)).toBe(0)
  })
})
