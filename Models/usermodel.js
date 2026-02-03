import mongoose from "mongoose";

// Mode Schema (CASH / ONLINE)
const modeSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["CASH", "ONLINE"],
      required: true,
    },
    balance: {
      type: Number,
      default: 0,
    },
  },
  { _id: false },
);

// Transaction Schema
const transactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["credit", "debit"], // credit = deposit, debit = spend
      required: true,
    },
    mode: {
      type: String,
      enum: ["CASH", "ONLINE"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    category: {
      type: String,
      enum: [
        "FOOD",
        "TRAVEL",
        "SHOPPING",
        "RENT",
        "BILLS",
        "ENTERTAINMENT",
        "HEALTH",
        "EDUCATION",
        "GROCERIES",
        "FUEL",
        "INVESTMENT",
        "OTHER",
      ],
    },

    note: {
      type: String,
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    // userId: { type: Number, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    modes: [modeSchema],
    transactions: [transactionSchema],
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);

export default User;
