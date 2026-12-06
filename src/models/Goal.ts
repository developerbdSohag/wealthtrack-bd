import mongoose, { Schema, type Document, type Model } from "mongoose";

export type GoalCategory =
  | "one_crore"
  | "emergency"
  | "retirement"
  | "house"
  | "education"
  | "debt_payoff"
  | "custom";

export interface IGoal extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  title: string;
  category: GoalCategory;
  targetAmount: number;
  currentAmount: number;
  monthlyContribution: number;
  annualSipStepUpPct: number;
  expectedReturnPct: number;
  inflationPct: number;
  durationYears: number;
  linkToNetWorth: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const goalSchema = new Schema<IGoal>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    category: {
      type: String,
      enum: [
        "one_crore",
        "emergency",
        "retirement",
        "house",
        "education",
        "debt_payoff",
        "custom",
      ],
      required: true,
    },
    targetAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    currentAmount: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    monthlyContribution: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    annualSipStepUpPct: {
      type: Number,
      required: true,
      min: 0,
      max: 30,
      default: 8,
    },
    expectedReturnPct: {
      type: Number,
      required: true,
      min: 2,
      max: 25,
      default: 11,
    },
    inflationPct: {
      type: Number,
      required: true,
      min: 0,
      max: 15,
      default: 6.5,
    },
    durationYears: {
      type: Number,
      required: true,
      min: 1,
      max: 40,
      default: 10,
    },
    linkToNetWorth: {
      type: Boolean,
      default: false,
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

goalSchema.index({ userId: 1, category: 1 });

export const GoalModel: Model<IGoal> =
  (mongoose.models.Goal as Model<IGoal>) ||
  mongoose.model<IGoal>("Goal", goalSchema);
