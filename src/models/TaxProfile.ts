import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { AssessmentYearId, TaxRegionType } from "@/config/tax-rules/bd-tax-rules";
import type { TaxpayerCategory } from "@/services/bd-tax-preview";

export interface ITaxProfile extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  assessmentYear: AssessmentYearId;
  taxpayerCategory: TaxpayerCategory;
  region: TaxRegionType;
  isFirstTimeFiler: boolean;
  hasDisabledDependent: boolean;
  salaryBreakdown: {
    basicPay: number;
    houseRentAllowance: number;
    medicalAllowance: number;
    conveyanceAllowance: number;
    festivalBonus: number;
    employerProvidentFund: number;
    wppfReceived: number;
    gratuityReceived: number;
  };
  otherIncome: {
    rentalIncome: number;
    businessOrFreelance: number;
    investmentAndDividend: number;
    otherTaxableIncome: number;
  };
  eligibleInvestments: {
    dpsContribution: number;
    sanchayapatraPurchase: number;
    providentFundBoth: number;
    lifeInsurancePremium: number;
    stocksAndMutualFunds: number;
  };
  tdsAndAdvanceTax: number;
  assetsStatement: {
    cashAndBankDeposits: number;
    investmentsAndSanchayapatra: number;
    propertyAndGold: number;
    totalLiabilities: number;
  };
  expenditureStatement: {
    householdAndFood: number;
    housingAndUtilities: number;
    transportAndMedical: number;
    educationAndPersonal: number;
    taxAndLoanInterestPaid: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const taxProfileSchema = new Schema<ITaxProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    assessmentYear: {
      type: String,
      enum: ["2026-2027", "2025-2026"],
      required: true,
    },
    taxpayerCategory: {
      type: String,
      enum: [
        "general",
        "woman_senior",
        "disabled_third_gender",
        "freedom_fighter",
      ],
      default: "general",
    },
    region: {
      type: String,
      enum: ["metro_dhaka_ctg", "other_city_corp", "other_area"],
      default: "metro_dhaka_ctg",
    },
    isFirstTimeFiler: { type: Boolean, default: false },
    hasDisabledDependent: { type: Boolean, default: false },
    salaryBreakdown: {
      basicPay: { type: Number, default: 0, min: 0 },
      houseRentAllowance: { type: Number, default: 0, min: 0 },
      medicalAllowance: { type: Number, default: 0, min: 0 },
      conveyanceAllowance: { type: Number, default: 0, min: 0 },
      festivalBonus: { type: Number, default: 0, min: 0 },
      employerProvidentFund: { type: Number, default: 0, min: 0 },
      wppfReceived: { type: Number, default: 0, min: 0 },
      gratuityReceived: { type: Number, default: 0, min: 0 },
    },
    otherIncome: {
      rentalIncome: { type: Number, default: 0, min: 0 },
      businessOrFreelance: { type: Number, default: 0, min: 0 },
      investmentAndDividend: { type: Number, default: 0, min: 0 },
      otherTaxableIncome: { type: Number, default: 0, min: 0 },
    },
    eligibleInvestments: {
      dpsContribution: { type: Number, default: 0, min: 0 },
      sanchayapatraPurchase: { type: Number, default: 0, min: 0 },
      providentFundBoth: { type: Number, default: 0, min: 0 },
      lifeInsurancePremium: { type: Number, default: 0, min: 0 },
      stocksAndMutualFunds: { type: Number, default: 0, min: 0 },
    },
    tdsAndAdvanceTax: { type: Number, default: 0, min: 0 },
    assetsStatement: {
      cashAndBankDeposits: { type: Number, default: 0, min: 0 },
      investmentsAndSanchayapatra: { type: Number, default: 0, min: 0 },
      propertyAndGold: { type: Number, default: 0, min: 0 },
      totalLiabilities: { type: Number, default: 0, min: 0 },
    },
    expenditureStatement: {
      householdAndFood: { type: Number, default: 0, min: 0 },
      housingAndUtilities: { type: Number, default: 0, min: 0 },
      transportAndMedical: { type: Number, default: 0, min: 0 },
      educationAndPersonal: { type: Number, default: 0, min: 0 },
      taxAndLoanInterestPaid: { type: Number, default: 0, min: 0 },
    },
  },
  {
    timestamps: true,
  }
);

taxProfileSchema.index({ userId: 1, assessmentYear: 1 }, { unique: true });

export const TaxProfileModel: Model<ITaxProfile> =
  (mongoose.models.TaxProfile as Model<ITaxProfile>) ||
  mongoose.model<ITaxProfile>("TaxProfile", taxProfileSchema);
