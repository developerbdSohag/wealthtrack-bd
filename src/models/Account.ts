import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { SupportedCurrency } from "@/types/finance";

export type AccountType =
  | "cash"
  | "bank"
  | "bkash"
  | "nagad"
  | "rocket"
  | "mfs"
  | "credit_card";

export interface IAccount extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  type: AccountType;
  balance: number;
  currency: SupportedCurrency;
  institution?: string;
  accountNumberMasked?: string;
  creditLimit?: number;
  includeInNetWorth: boolean;
  isArchived: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const accountSchema = new Schema<IAccount>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    type: {
      type: String,
      enum: ["cash", "bank", "bkash", "nagad", "rocket", "mfs", "credit_card"],
      required: true,
    },
    // For asset accounts (cash/bank/MFS): current available balance.
    // For credit_card: current outstanding balance owed.
    balance: {
      type: Number,
      required: true,
      default: 0,
    },
    currency: {
      type: String,
      enum: ["BDT", "USD"],
      default: "BDT",
    },
    institution: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    accountNumberMasked: {
      type: String,
      trim: true,
      maxlength: 20,
    },
    creditLimit: {
      type: Number,
      min: 0,
    },
    includeInNetWorth: {
      type: Boolean,
      default: true,
    },
    isArchived: {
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

accountSchema.index({ userId: 1, isArchived: 1, type: 1 });
accountSchema.index({ userId: 1, name: 1 });

export const AccountModel: Model<IAccount> =
  (mongoose.models.Account as Model<IAccount>) ||
  mongoose.model<IAccount>("Account", accountSchema);
