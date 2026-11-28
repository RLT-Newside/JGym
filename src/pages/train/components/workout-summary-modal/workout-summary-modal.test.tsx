import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Exercise, Session } from '../../../../types'
import { WorkoutSummaryModal } from './workout-summary-modal'

const exercise = (id: string, name: string): Exercise => ({
  id,
  name,
  muscleGroups: [],
  primaryMuscles: [],
  secondaryMuscles: [],
  notes: '',
  createdAt: '2026-01-01',
})

const session: Session = {
  id: 's1',
  date: '2026-11-26T10:00:00.000Z',
  label: 'Push',
  entries: [
    { exerciseId: 'bench', sets: [{ reps: 7, weight: 80, unit: 'kg', spotReps: 2, done: true }] },
    {
      exerciseId: 'row',
      sets: [
        { reps: 8, weight: 20, unit: 'kg', side: 'left', done: true },
        { reps: 7, weight: 20, unit: 'kg', side: 'right', done: true },
      ],
    },
  ],
}

describe('WorkoutSummaryModal', () => {
  it('lists spot reps and numbers both sides of a pair alike', () => {
    render(
      <WorkoutSummaryModal
        session={session}
        sessions={[]}
        exercises={[exercise('bench', 'Bench Press'), exercise('row', 'One-Arm Row')]}
        savedPlans={[]}
        elapsed={1800}
        onClose={vi.fn()}
      />,
    )

    expect(screen.getByText('1. 7+2×80kg')).toBeInTheDocument()
    expect(screen.getByText('1. L 8×20kg 1. R 7×20kg')).toBeInTheDocument()
  })
})
