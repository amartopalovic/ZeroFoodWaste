import type { LoginData, SignupData } from '@zfw/shared'
import bcrypt from 'bcryptjs'
import { mongo } from 'mongoose'
import { User, type UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'

const HASH_ROUNDS = 10
const DUPLICATE_KEY_CODE = 11000

export const BLOCKED_MESSAGE =
  'Your account is blocked. Contact the administrator.'

export function hashPassword(password: string) {
  return bcrypt.hash(password, HASH_ROUNDS)
}

// Checks the password of a user who is already logged in.
export async function isPasswordOf(user: UserDocument, password: string) {
  const stored = await User.findById(user._id).select('+passwordHash')
  return stored !== null && bcrypt.compare(password, stored.passwordHash)
}

function emailTakenError() {
  return new AppError(409, 'An account with this email already exists.')
}

export async function signUp({ password, ...data }: SignupData) {
  if (await User.exists({ email: data.email })) throw emailTakenError()

  const passwordHash = await hashPassword(password)
  try {
    return await User.create({ ...data, passwordHash })
  } catch (error) {
    // Two signups with the same email at the same moment: the database refuses the second.
    if (
      error instanceof mongo.MongoServerError &&
      error.code === DUPLICATE_KEY_CODE
    ) {
      throw emailTakenError()
    }
    throw error
  }
}

export async function logIn({ email, password }: LoginData) {
  const user = await User.findOne({ email }).select('+passwordHash')
  const isPasswordRight =
    user !== null && (await bcrypt.compare(password, user.passwordHash))

  // The same answer for both cases, so it does not reveal which accounts exist.
  if (!isPasswordRight) throw new AppError(401, 'Wrong email or password.')
  if (user.blocked) throw new AppError(403, BLOCKED_MESSAGE)
  return user
}
