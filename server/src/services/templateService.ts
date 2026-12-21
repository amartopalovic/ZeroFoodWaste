import type { MealTemplate as MealTemplateData } from '@zfw/shared'
import { MealTemplate } from '../models/MealTemplate.ts'
import type { UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'

// By title
export function listTemplates(user: UserDocument) {
  return MealTemplate.find({ owner: user._id }).sort({ title: 1 })
}

// A template with the same title is replaced.
export async function saveTemplate(user: UserDocument, data: MealTemplateData) {
  await MealTemplate.updateOne(
    { owner: user._id, title: data.title },
    { ...data, description: data.description ?? '' },
    { upsert: true },
  )
}

export async function deleteTemplate(user: UserDocument, id: string) {
  if (
    !/^[a-f0-9]{24}$/.test(id) ||
    !(await MealTemplate.deleteOne({ owner: user._id, _id: id })).deletedCount
  )
    throw new AppError(404, 'Template not found.')
}
