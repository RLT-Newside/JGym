import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { Exercise, Session, SessionExerciseEntry } from '../../../../types'
import { ExerciseEntryComponent } from './exercise-entry'

const exercise: Exercise = {
  id: 'ex1',
  name: 'Barbell Squat',
  muscleGroups: [],
  primaryMuscles: [],
  secondaryMuscles: [],
  notes: '',
  createdAt: '2026-01-01',
}

const entry: SessionExerciseEntry = {
  exerciseId: 'ex1',
  sets: [{ reps: 5, weight: 100, unit: 'kg' }],
}

describe('ExerciseEntryComponent', () => {
  it('opens the exercise detail when the name is clicked (active entry)', async () => {
    const onOpenDetail = vi.fn()
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={entry}
        sessions={[]}
        onChange={vi.fn()}
        onRemove={vi.fn()}
        onOpenDetail={onOpenDetail}
      />,
    )
    await userEvent.click(screen.getByText('Barbell Squat'))
    expect(onOpenDetail).toHaveBeenCalledOnce()
  })

  it('opens the exercise detail from the finished view too', async () => {
    const onOpenDetail = vi.fn()
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={{ ...entry, finished: true }}
        sessions={[]}
        onChange={vi.fn()}
        onRemove={vi.fn()}
        onOpenDetail={onOpenDetail}
      />,
    )
    await userEvent.click(screen.getByText('Barbell Squat'))
    expect(onOpenDetail).toHaveBeenCalledOnce()
  })

  it('shows the replace button when onReplace is provided', () => {
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={entry}
        sessions={[]}
        onChange={vi.fn()}
        onRemove={vi.fn()}
        onReplace={vi.fn()}
      />,
    )
    expect(screen.getByTitle('Replace exercise')).toBeInTheDocument()
  })

  it('calls onReplace when the replace button is clicked', async () => {
    const onReplace = vi.fn()
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={entry}
        sessions={[]}
        onChange={vi.fn()}
        onRemove={vi.fn()}
        onReplace={onReplace}
      />,
    )
    await userEvent.click(screen.getByTitle('Replace exercise'))
    expect(onReplace).toHaveBeenCalledOnce()
  })

  it('does not show the replace button when onReplace is not provided', () => {
    render(
      <ExerciseEntryComponent exercise={exercise} entry={entry} sessions={[]} onChange={vi.fn()} onRemove={vi.fn()} />,
    )
    expect(screen.queryByTitle('Replace exercise')).not.toBeInTheDocument()
  })

  it('shows move up and down buttons when both handlers are provided', () => {
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={entry}
        sessions={[]}
        onChange={vi.fn()}
        onRemove={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />,
    )
    expect(screen.getByTitle('Move exercise up')).toBeInTheDocument()
    expect(screen.getByTitle('Move exercise down')).toBeInTheDocument()
  })

  it('calls onMoveUp when move up button is clicked', async () => {
    const onMoveUp = vi.fn()
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={entry}
        sessions={[]}
        onChange={vi.fn()}
        onRemove={vi.fn()}
        onMoveUp={onMoveUp}
        onMoveDown={vi.fn()}
      />,
    )
    await userEvent.click(screen.getByTitle('Move exercise up'))
    expect(onMoveUp).toHaveBeenCalledOnce()
  })

  it('disables move up button when onMoveUp is not provided', () => {
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={entry}
        sessions={[]}
        onChange={vi.fn()}
        onRemove={vi.fn()}
        onMoveDown={vi.fn()}
      />,
    )
    const upBtn = screen.getByTitle('Move exercise up')
    expect(upBtn).toBeDisabled()
  })

  it('does not show move buttons when neither handler is provided', () => {
    render(
      <ExerciseEntryComponent exercise={exercise} entry={entry} sessions={[]} onChange={vi.fn()} onRemove={vi.fn()} />,
    )
    expect(screen.queryByTitle('Move exercise up')).not.toBeInTheDocument()
    expect(screen.queryByTitle('Move exercise down')).not.toBeInTheDocument()
  })

  it('shows warmup default prompt after adding a warmup set when onUpdateExercise is provided', async () => {
    const onUpdateExercise = vi.fn()
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={entry}
        sessions={[]}
        onChange={vi.fn()}
        onRemove={vi.fn()}
        onUpdateExercise={onUpdateExercise}
      />,
    )
    await userEvent.click(screen.getByText('Warmup'))
    expect(screen.getByText('Default Warmup')).toBeInTheDocument()
  })

  it('calls onUpdateExercise with defaultWarmup: true when user confirms prompt', async () => {
    const onUpdateExercise = vi.fn()
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={entry}
        sessions={[]}
        onChange={vi.fn()}
        onRemove={vi.fn()}
        onUpdateExercise={onUpdateExercise}
      />,
    )
    await userEvent.click(screen.getByText('Warmup'))
    await userEvent.click(screen.getByRole('button', { name: 'Make default' }))
    expect(onUpdateExercise).toHaveBeenCalledWith({ ...exercise, defaultWarmup: true })
  })

  it('does not show warmup default prompt when exercise already has defaultWarmup: true', async () => {
    const onUpdateExercise = vi.fn()
    render(
      <ExerciseEntryComponent
        exercise={{ ...exercise, defaultWarmup: true }}
        entry={entry}
        sessions={[]}
        onChange={vi.fn()}
        onRemove={vi.fn()}
        onUpdateExercise={onUpdateExercise}
      />,
    )
    await userEvent.click(screen.getByText('Warmup'))
    expect(screen.queryByText('Default Warmup')).not.toBeInTheDocument()
  })

  it('does not show warmup default prompt when onUpdateExercise is not provided', async () => {
    render(
      <ExerciseEntryComponent exercise={exercise} entry={entry} sessions={[]} onChange={vi.fn()} onRemove={vi.fn()} />,
    )
    await userEvent.click(screen.getByText('Warmup'))
    expect(screen.queryByText('Default Warmup')).not.toBeInTheDocument()
  })

  it('shows "Set target" button when no repRange is set', () => {
    render(
      <ExerciseEntryComponent exercise={exercise} entry={entry} sessions={[]} onChange={vi.fn()} onRemove={vi.fn()} />,
    )
    expect(screen.getByTitle('Set rep range target')).toBeInTheDocument()
  })

  it('shows existing repRange with edit button', () => {
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={{ ...entry, repRange: '8-12' }}
        sessions={[]}
        onChange={vi.fn()}
        onRemove={vi.fn()}
      />,
    )
    expect(screen.getByTitle('Edit rep range target')).toBeInTheDocument()
    expect(screen.getByText(/Target: 8-12 reps/)).toBeInTheDocument()
  })

  it('opens inline editor when "Set target" is clicked', async () => {
    render(
      <ExerciseEntryComponent exercise={exercise} entry={entry} sessions={[]} onChange={vi.fn()} onRemove={vi.fn()} />,
    )
    await userEvent.click(screen.getByTitle('Set rep range target'))
    expect(screen.getByRole('textbox', { name: 'Rep range target' })).toBeInTheDocument()
  })

  it('opens inline editor pre-filled with existing repRange when edit button is clicked', async () => {
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={{ ...entry, repRange: '8-12' }}
        sessions={[]}
        onChange={vi.fn()}
        onRemove={vi.fn()}
      />,
    )
    await userEvent.click(screen.getByTitle('Edit rep range target'))
    const input = screen.getByRole('textbox', { name: 'Rep range target' }) as HTMLInputElement
    expect(input.value).toBe('8-12')
  })

  it('calls onChange with new repRange when a valid value is saved', async () => {
    const onChange = vi.fn()
    const entryWithRange: SessionExerciseEntry = { ...entry, repRange: '8-12' }
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={entryWithRange}
        sessions={[]}
        onChange={onChange}
        onRemove={vi.fn()}
      />,
    )
    await userEvent.click(screen.getByTitle('Edit rep range target'))
    const input = screen.getByRole('textbox', { name: 'Rep range target' })
    await userEvent.clear(input)
    await userEvent.type(input, '10-15')
    await userEvent.click(screen.getByTitle('Save target'))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ repRange: '10-15' }))
  })

  it('calls onChange with undefined repRange when input is cleared and saved', async () => {
    const onChange = vi.fn()
    const entryWithRange: SessionExerciseEntry = { ...entry, repRange: '8-12' }
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={entryWithRange}
        sessions={[]}
        onChange={onChange}
        onRemove={vi.fn()}
      />,
    )
    await userEvent.click(screen.getByTitle('Edit rep range target'))
    const input = screen.getByRole('textbox', { name: 'Rep range target' })
    await userEvent.clear(input)
    await userEvent.click(screen.getByTitle('Save target'))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ repRange: undefined }))
  })

  it('does not call onChange with an invalid repRange value', async () => {
    const onChange = vi.fn()
    render(
      <ExerciseEntryComponent exercise={exercise} entry={entry} sessions={[]} onChange={onChange} onRemove={vi.fn()} />,
    )
    await userEvent.click(screen.getByTitle('Set rep range target'))
    const input = screen.getByRole('textbox', { name: 'Rep range target' })
    await userEvent.type(input, 'notvalid')
    await userEvent.click(screen.getByTitle('Save target'))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('cancels editing without calling onChange when cancel is clicked', async () => {
    const onChange = vi.fn()
    const entryWithRange: SessionExerciseEntry = { ...entry, repRange: '8-12' }
    render(
      <ExerciseEntryComponent
        exercise={exercise}
        entry={entryWithRange}
        sessions={[]}
        onChange={onChange}
        onRemove={vi.fn()}
      />,
    )
    await userEvent.click(screen.getByTitle('Edit rep range target'))
    await userEvent.click(screen.getByTitle('Cancel'))
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByRole('textbox', { name: 'Rep range target' })).not.toBeInTheDocument()
  })

  it('saves repRange when Enter is pressed', async () => {
    const onChange = vi.fn()
    render(
      <ExerciseEntryComponent exercise={exercise} entry={entry} sessions={[]} onChange={onChange} onRemove={vi.fn()} />,
    )
    await userEvent.click(screen.getByTitle('Set rep range target'))
    const input = screen.getByRole('textbox', { name: 'Rep range target' })
    await userEvent.type(input, '6-10{Enter}')
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ repRange: '6-10' }))
  })

  it('cancels editing when Escape is pressed', async () => {
    const onChange = vi.fn()
    render(
      <ExerciseEntryComponent exercise={exercise} entry={entry} sessions={[]} onChange={onChange} onRemove={vi.fn()} />,
    )
    await userEvent.click(screen.getByTitle('Set rep range target'))
    const input = screen.getByRole('textbox', { name: 'Rep range target' })
    await userEvent.type(input, '6-10{Escape}')
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByRole('textbox', { name: 'Rep range target' })).not.toBeInTheDocument()
  })
})

// An entry whose changes are kept, like on the train page.
function EditableEntry({ initial }: { initial: SessionExerciseEntry }) {
  const [current, setCurrent] = useState(initial)
  return (
    <ExerciseEntryComponent
      exercise={exercise}
      entry={current}
      sessions={[]}
      onChange={setCurrent}
      onRemove={vi.fn()}
    />
  )
}

const fieldValues = (placeholder: string) =>
  screen.getAllByPlaceholderText(placeholder).map((field) => (field as HTMLInputElement).value)

describe('ExerciseEntryComponent rows after sets move', () => {
  it('shows the remaining sets after a set in the middle is deleted', async () => {
    render(
      <EditableEntry
        initial={{
          exerciseId: 'ex1',
          sets: [
            { reps: 5, weight: 100, unit: 'kg' },
            { reps: 6, weight: 110, unit: 'kg' },
            { reps: 7, weight: 120, unit: 'kg' },
          ],
        }}
      />,
    )

    const secondRow = screen.getAllByPlaceholderText('Reps')[1].parentElement as HTMLElement
    const buttons = within(secondRow).getAllByRole('button')
    await userEvent.click(buttons[buttons.length - 1])

    expect(fieldValues('Reps')).toEqual(['5', '7'])
    expect(fieldValues('Weight')).toEqual(['100', '120'])
  })

  it('keeps every set in its row when a warmup goes in front', async () => {
    render(
      <EditableEntry
        initial={{
          exerciseId: 'ex1',
          sets: [
            { reps: 8, weight: 80, unit: 'kg' },
            { reps: 6, weight: 90, unit: 'kg' },
          ],
        }}
      />,
    )

    await userEvent.click(screen.getByText('Warmup'))

    expect(fieldValues('Reps')).toEqual(['6', '8', '6'])
    expect(fieldValues('Weight')).toEqual(['90', '80', '90'])
  })
})

describe('ExerciseEntryComponent unilateral and spot sets', () => {
  const row: Exercise = { ...exercise, id: 'ex2', name: 'One-Arm Row', unilateral: true }

  it('adds a left/right pair when a set is added to a unilateral exercise', async () => {
    const onChange = vi.fn()
    const pair: SessionExerciseEntry = {
      exerciseId: 'ex2',
      sets: [
        { reps: 8, weight: 20, unit: 'kg', side: 'left', done: true },
        { reps: 7, weight: 20, unit: 'kg', side: 'right', done: true },
      ],
    }
    render(<ExerciseEntryComponent exercise={row} entry={pair} sessions={[]} onChange={onChange} onRemove={vi.fn()} />)

    await userEvent.click(screen.getByText('Add Set'))

    expect(onChange).toHaveBeenCalledWith({
      ...pair,
      sets: [
        ...pair.sets,
        { reps: 8, weight: 20, unit: 'kg', side: 'left' },
        { reps: 7, weight: 20, unit: 'kg', side: 'right' },
      ],
    })
  })

  it('gives both sides of a pair the same set number', () => {
    const pairs: SessionExerciseEntry = {
      exerciseId: 'ex2',
      sets: [
        { reps: 0, weight: 20, unit: 'kg', side: 'left' },
        { reps: 0, weight: 20, unit: 'kg', side: 'right' },
        { reps: 0, weight: 20, unit: 'kg', side: 'left' },
        { reps: 0, weight: 20, unit: 'kg', side: 'right' },
      ],
    }
    render(<ExerciseEntryComponent exercise={row} entry={pairs} sessions={[]} onChange={vi.fn()} onRemove={vi.fn()} />)

    expect(screen.getAllByText('1')).toHaveLength(2)
    expect(screen.getAllByText('2')).toHaveLength(2)
  })

  it('shows spot reps and sides from last time', () => {
    const last: Session = {
      id: 's1',
      date: '2026-11-20T10:00:00.000Z',
      label: '',
      entries: [
        {
          exerciseId: 'ex2',
          sets: [
            { reps: 7, weight: 22, unit: 'kg', side: 'left', spotReps: 2 },
            { reps: 8, weight: 22, unit: 'kg', side: 'right' },
          ],
        },
      ],
    }
    render(
      <ExerciseEntryComponent exercise={row} entry={entry} sessions={[last]} onChange={vi.fn()} onRemove={vi.fn()} />,
    )

    expect(screen.getByText('Last: L 7+2×22kg / R 8×22kg')).toBeInTheDocument()
  })
})
