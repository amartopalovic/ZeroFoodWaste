import { Schema } from 'mongoose'

// A point in the form MongoDB uses for map searches (GeoJSON). Longitude comes first.
export const pointSchema = new Schema(
  {
    type: { type: String, enum: ['Point'], required: true },
    coordinates: { type: [Number], required: true },
  },
  { _id: false },
)
