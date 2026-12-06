import mongoose, { Schema, type Document, type Model } from "mongoose";

export type LiabilityType =
  | "personal_loan"
  | "home_loan"
  | "car_loan"
  | "credit_card"
  | "informal_borrowed"
  | "lent_to_others";

export type LiabilityStatus = "active" | "settled";

export interface ILiability extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  type: LiabilityType;
  title: string;
  counterparty: string;
  principalAmount: number;
  outstandingAmount: number;
  interestRatePct: number;
  emiAmount: number;
  tenureMonths: number;
  nextDueDate?: Date;
  status: LiabilityStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const liabilitySchema = new Schema<ILiability>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "personal_loan",
        "home_loan",
        "car_loan",
        "credit_card",
        "informal_borrowed",
        "lent_to_others",
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    counterparty: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    principalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    outstandingAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    interestRatePct: {
      type: Number,
      required: true,
      min: 0,
      max: 60,
      default: 0,
    },
    emiAmount: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    tenureMonths: {
      type: Number,
      required: true,
      min: 1,
      max: 480,
      default: 12,
    },
    nextDueDate: {
      type: Date,
    },
    status: {
      type: String,
      enum: ["active", "settled"],
      default: "active",
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
  {
    timestamps: true,
  }
);

liabilitySchema.index({ userId: 1, status: 1, nextDueDate: 1 });

export const LiabilityModel: Model<ILiability> =
  (mongoose.models.Liability as Model<ILiability>) ||
  mongoose.model<ILiability>("Liability", liabilitySchema);
