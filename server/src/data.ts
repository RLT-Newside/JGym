// Copyright (C) 2024-2026 Justin Marty (RLT-Newside). Licensed under GPL-3.0.
import {
  type Exercise,
  type FoodEntry,
  migrateExercise,
  type NutritionGoal,
  type Session,
  type WaterEntry,
  type WeightEntry,
} from '../../src/types/index.ts'

/** A JGym backup as the app exports it: every `gym_*` storage key with its parsed value. */
export type Snapshot = Record<string, unknown>

/** The parts of a backup the statistics are built from. */
export interface TrainingData {
  exercises: Exercise[]
  sessions: Session[]
  weight: WeightEntry[]
  food: FoodEntry[]
  water: WaterEntry[]
  goal?: NutritionGoal
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** True for an object that holds at least one JGym storage key. */
export function isSnapshot(value: unknown): value is Snapshot {
  return isObject(value) && Object.keys(value).some((key) => key.startsWith('gym_'))
}

const list = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : [])

export function readTrainingData(snapshot: Snapshot): TrainingData {
  const goal = snapshot.gym_nutrition_goal
  return {
    exercises: list<Exercise>(snapshot.gym_exercises).map(migrateExercise),
    sessions: list<Session>(snapshot.gym_sessions),
    weight: list<WeightEntry>(snapshot.gym_weight),
    food: list<FoodEntry>(snapshot.gym_food),
    water: list<WaterEntry>(snapshot.gym_water),
    goal: isObject(goal) ? (goal as unknown as NutritionGoal) : undefined,
  }
}
