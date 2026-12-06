import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { ExchangeCode, MarketPriceSource } from "@/types/finance";

export type InvestmentAssetType =
  | "dps"
  | "fdr"
  | "sanchayapatra"
  | "mutual_fund"
  | "sip"
  | "stock"
  | "bond"
  | "gold"
  | "other";

export interface IInvestment extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  assetType: InvestmentAssetType;
  name: string;
  symbol?: string;
  exchange: ExchangeCode | "NONE";
  institution?: string;
  initialInvestment: number;
  monthlyContribution: number;
  purchaseDate: Date;
  maturityDate?: Date;
  interestRatePct?: number;
  units: number;
  avgBuyPrice: number;
  currentUnitPrice: number;
  currentValue: number;
  realizedPnl: number;
  dividendIncome: number;
  priceSource: MarketPriceSource;
  lastPriceUpdatedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const investmentSchema = new Schema<IInvestment>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    assetType: {
      type: String,
      enum: [
        "dps",
        "fdr",
        "sanchayapatra",
        "mutual_fund",
        "sip",
        "stock",
        "bond",
        "gold",
        "other",
      ],
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    symbol: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 30,
    },
    exchange: {
      type: String,
      enum: ["DSE", "CSE", "NONE"],
      default: "NONE",
    },
    institution: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    initialInvestment: {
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
    purchaseDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    maturityDate: {
      type: Date,
    },
    interestRatePct: {
      type: Number,
      min: 0,
      max: 100,
    },
    units: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    avgBuyPrice: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    currentUnitPrice: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    currentValue: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    realizedPnl: {
      type: Number,
      required: true,
      default: 0,
    },
    dividendIncome: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    priceSource: {
      type: String,
      enum: ["OFFICIAL_FEED", "EXCHANGE_SNAPSHOT", "MANUAL"],
      default: "MANUAL",
    },
    lastPriceUpdatedAt: {
      type: Date,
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

investmentSchema.index({ userId: 1, assetType: 1 });
investmentSchema.index({ userId: 1, exchange: 1, symbol: 1 });

export const InvestmentModel: Model<IInvestment> =
  (mongoose.models.Investment as Model<IInvestment>) ||
  mongoose.model<IInvestment>("Investment", investmentSchema);
