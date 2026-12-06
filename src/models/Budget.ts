import mongoose, { Schema, type Document, type Model } from "mongoose";

export type BudgetPeriod = "monthly" | "yearly";

export interface IBudget extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  period: BudgetPeriod;
  year: number;
  month: number; // 1..12 for monthly, 0 for yearly
  category: string;
  limitAmount: number;
  alertThresholdPct: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const budgetSchema = new Schema<IBudget>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    period: {
      type: String,
      enum: ["monthly", "yearly"],
      required: true,
      default: "monthly",
    },
    year: {
      type: Number,
      required: true,
      min: 2000,
      max: 2100,
    },
    month: {
      type: Number,
      required: true,
      min: 0,
      max: 12,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    limitAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    alertThresholdPct: {
      type: Number,
      required: true,
      min: 10,
      max: 100,
      default: 80,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 200,
    },
  },
  {
    timestamps: true,
  }
);

budgetSchema.index(
  { userId: 1, period: 1, year: 1, month: 1, category: 1 },
  { unique: true }
);

export const BudgetModel: Model<IBudget> =
  (mongoose.models.Budget as Model<IBudget>) ||
  mongoose.model<IBudget>("Budget", budgetSchema);
