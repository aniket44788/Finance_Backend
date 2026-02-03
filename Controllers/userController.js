import User from "../Models/usermodel.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const VALID_MODES = ["CASH", "ONLINE"];
const VALID_CATEGORIES = [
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
];

export const register = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    // ✅ Required fields check
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // ✅ Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // ✅ Create user with auto-generated userId
    const user = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      modes: [
        { type: "CASH", balance: 0 },
        { type: "ONLINE", balance: 0 },
      ],
    });

    // ✅ Generate JWT token
    const token = jwt.sign({ id: user._id }, process.env.USER_KEY, {
      expiresIn: "700d",
    });

    // ✅ Send response
    res.status(201).json({
      message: "User registered successfully",
      token,
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        modes: user.modes,
      },
    });
  } catch (err) {
    console.error(err);

    // 🔹 Fallback server error
    res.status(500).json({ message: "Server error" });
  }
};

export const login = async (req, res) => {
  try {
    const { email, phone, password } = req.body;

    if ((!email && !phone) || !password)
      return res
        .status(400)
        .json({ message: "Email or phone and password required" });

    const user = await User.findOne({ $or: [{ email }, { phone }] });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign({ id: user._id }, process.env.USER_KEY, {
      expiresIn: "7d",
    });

    res.json({
      message: "Login successful",
      token,
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        modes: user.modes,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const addMoney = async (req, res) => {
  try {
    const { mode, amount, note } = req.body;
    const user = req.user;

    // 🔴 required fields
    if (!mode || amount === undefined) {
      return res.status(400).json({
        message: "mode and amount are required",
      });
    }

    // 🔴 validate mode
    if (!VALID_MODES.includes(mode)) {
      return res.status(400).json({
        message: "Invalid mode. Allowed: CASH, ONLINE",
      });
    }

    // 🔴 validate amount
    const money = Number(amount);
    if (isNaN(money) || money <= 0) {
      return res.status(400).json({
        message: "Amount must be a positive number",
      });
    }

    // 🔴 note length check (optional)
    if (note && note.length > 200) {
      return res.status(400).json({
        message: "Note can be max 200 characters",
      });
    }

    // 🔎 find mode
    const userMode = user.modes.find((m) => m.type === mode);
    if (!userMode) {
      return res.status(404).json({
        message: "Mode not found for user",
      });
    }

    // ✅ add balance
    userMode.balance += money;

    // ✅ add transaction
    user.transactions.push({
      type: "credit",
      mode,
      amount: money,
      note,
    });

    await user.save();

    res.status(200).json({
      message: "Money added successfully",
      mode,
      balance: userMode.balance,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

export const spendMoney = async (req, res) => {
  try {
    const { mode, amount, category, note } = req.body;
    const user = req.user;

    // 🔴 required fields
    if (!mode || amount === undefined || !category) {
      return res.status(400).json({
        message: "mode, amount and category are required",
      });
    }

    // 🔴 validate mode
    if (!VALID_MODES.includes(mode)) {
      return res.status(400).json({
        message: "Invalid mode. Allowed: CASH, ONLINE",
      });
    }

    // 🔴 validate category
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({
        message: "Invalid category",
      });
    }

    // 🔴 validate amount
    const money = Number(amount);
    if (isNaN(money) || money <= 0) {
      return res.status(400).json({
        message: "Amount must be a positive number",
      });
    }

    // 🔎 find selected wallet
    const selectedMode = user.modes.find((m) => m.type === mode);
    if (!selectedMode) {
      return res.status(404).json({
        message: `${mode} account not found`,
      });
    }

    // 🚨 IMPORTANT BUSINESS RULE
    // CASH is empty
    if (selectedMode.balance <= 0) {
      return res.status(400).json({
        message: `No ${mode} balance available`,
      });
    }

    // 🚨 Not enough balance in selected mode
    if (selectedMode.balance < money) {
      return res.status(400).json({
        message: `Insufficient ${mode} balance`,
      });
    }

    // ✅ deduct balance ONLY from selected mode
    selectedMode.balance -= money;

    // ✅ save transaction
    user.transactions.push({
      type: "debit",
      mode,
      amount: money,
      category,
      note,
    });

    await user.save();

    res.status(200).json({
      message: "Money spent successfully",
      spentFrom: mode,
      remainingBalance: selectedMode.balance,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Server error",
    });
  }
};



export const getUserProfile = async (req, res) => {
  try {
    const userId = req.user.id; // JWT middleware se aa raha hoga

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // ---------- MODE BALANCES ----------
    let cashBalance = 0;
    let onlineBalance = 0;

    user.modes.forEach((m) => {
      if (m.type === "CASH") cashBalance = m.balance;
      if (m.type === "ONLINE") onlineBalance = m.balance;
    });

    // ---------- TRANSACTION SUMMARY ----------
    let totalIncome = 0;
    let totalExpense = 0;

    user.transactions.forEach((tx) => {
      if (tx.type === "credit") totalIncome += tx.amount;
      if (tx.type === "debit") totalExpense += tx.amount;
    });

    const netBalance = totalIncome - totalExpense;

    res.status(200).json({
      success: true,
      profile: {
        name: user.name,
        email: user.email,
        phone: user.phone,
      },
      balances: {
        CASH: cashBalance,
        ONLINE: onlineBalance,
      },
      summary: {
        totalIncome,
        totalExpense,
        netBalance,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
