import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { ExchangeCode, MarketPriceSource } from "@/types/finance";

export interface IMarketQuote extends Document {
  _id: mongoose.Types.ObjectId;
  exchange: ExchangeCode;
  symbol: string;
  ltp: number;
  high: number;
  low: number;
  closePrice: number;
  ycp: number;
  change: number;
  changePct: number;
  volume: number;
  source: MarketPriceSource;
  fetchedAt: Date;
}

const marketQuoteSchema = new Schema<IMarketQuote>(
  {
    exchange: {
      type: String,
      enum: ["DSE", "CSE"],
      required: true,
    },
    symbol: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    ltp: { type: Number, required: true, min: 0 },
    high: { type: Number, required: true, min: 0, default: 0 },
    low: { type: Number, required: true, min: 0, default: 0 },
    closePrice: { type: Number, required: true, min: 0, default: 0 },
    ycp: { type: Number, required: true, min: 0, default: 0 },
    change: { type: Number, required: true, default: 0 },
    changePct: { type: Number, required: true, default: 0 },
    volume: { type: Number, required: true, min: 0, default: 0 },
    source: {
      type: String,
      enum: ["OFFICIAL_FEED", "EXCHANGE_SNAPSHOT", "MANUAL"],
      default: "EXCHANGE_SNAPSHOT",
    },
    fetchedAt: { type: Date, required: true, default: Date.now },
  },
  {
    timestamps: true,
  }
);

marketQuoteSchema.index({ exchange: 1, symbol: 1 }, { unique: true });

export const MarketQuoteModel: Model<IMarketQuote> =
  (mongoose.models.MarketQuote as Model<IMarketQuote>) ||
  mongoose.model<IMarketQuote>("MarketQuote", marketQuoteSchema);
