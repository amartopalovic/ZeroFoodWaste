import type { MealTemplateDocument } from '../models/MealTemplate.ts'

// The one shape in which a meal template is sent to its owner
export function toTemplateAnswer(template: MealTemplateDocument) {
  return {
    id: template.id as string,
    title: template.title,
    description: template.description,
    category: template.category,
    priceType: template.priceType,
    price: template.price,
    count: template.count,
    pickupUntil: template.pickupUntil,
  }
}
