import { Schema, model } from 'mongoose'

const donationSchema = new Schema(
  {
    donor: { type: Schema.Types.ObjectId, required: true, index: true },
    title: { type: String, required: true },
    amount: { type: Number, required: true },
    provider: { type: String, required: true },
    reference: { type: String, required: true, unique: true },
    packageId: Schema.Types.ObjectId,
    collected: { type: Boolean, default: false },
    balance: Number,
    claims: { type: [Schema.Types.ObjectId], default: undefined },
  },
  { timestamps: true },
)
// A delivery may draw from only one contribution.
donationSchema.index({ claims: 1 }, { unique: true, sparse: true })
export const Donation = model('Donation', donationSchema)
