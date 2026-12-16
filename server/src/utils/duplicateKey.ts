import { mongo } from 'mongoose'

const DUPLICATE_KEY_CODE = 11000

// When a unique index of the database refused a document, the fields of that index.
// Otherwise undefined.
export function getDuplicateFields(error: unknown) {
  const isDuplicate =
    error instanceof mongo.MongoServerError && error.code === DUPLICATE_KEY_CODE
  return isDuplicate ? Object.keys(error.keyPattern ?? {}) : undefined
}
