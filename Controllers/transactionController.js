export const getTransactions = async (req, res) => {
  try {
    const user = req.user;
    const { type, mode, category, from, to } = req.query;

    let transactions = [...user.transactions];

    // 🔹 Filters
    if (type) {
      transactions = transactions.filter((t) => t.type === type);
    }

    if (mode) {
      transactions = transactions.filter((t) => t.mode === mode);
    }

    if (category) {
      transactions = transactions.filter((t) => t.category === category);
    }

    if (from && to) {
      const fromDate = new Date(from);
      const toDate = new Date(to);

      transactions = transactions.filter((t) => {
        const d = new Date(t.date);
        return d >= fromDate && d <= toDate;
      });
    }

    // 🔹 Sort latest first
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    // 🔹 Calculations
    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach((t) => {
      if (t.type === "credit") totalIncome += t.amount;
      if (t.type === "debit") totalExpense += t.amount;
    });

    // 🔹 Mode-wise balance
    const modeBalance = {};
    user.modes.forEach((m) => {
      modeBalance[m.type] = m.balance;
    });

    // 🔹 Category-wise expense
    const categorySummary = {};
    transactions
      .filter((t) => t.type === "debit")
      .forEach((t) => {
        categorySummary[t.category] =
          (categorySummary[t.category] || 0) + t.amount;
      });

    res.json({
      totalTransactions: transactions.length,
      summary: {
        totalIncome,
        totalExpense,
        netBalance: totalIncome - totalExpense,
      },
      modeBalance,
      categorySummary,
      transactions,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const categorySummary = async (req, res) => {
  try {
    const user = req.user;

    const summary = {};

    user.transactions
      .filter((t) => t.type === "debit")
      .forEach((t) => {
        summary[t.category] = (summary[t.category] || 0) + t.amount;
      });

    res.json(summary);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const monthlyReport = async (req, res) => {
  try {
    const user = req.user;

    const month = Number(req.query.month); // 1 - 12
    const year = Number(req.query.year);

    // Validation
    if (!month || !year || month < 1 || month > 12) {
      return res.status(400).json({
        message: "Valid month (1-12) and year are required",
      });
    }

    // Month boundaries
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    let totalIncome = 0;
    let totalExpense = 0;

    const dailyExpenseMap = {};
    const categorySummary = {};
    const modeSummary = { CASH: 0, ONLINE: 0 };

    let highestSpendingDay = { date: null, amount: 0 };

    // Process transactions
    user.transactions.forEach(t => {
      const d = new Date(t.date);

      // Filter only this month
      if (d >= startDate && d <= endDate) {
        if (t.type === "credit") {
          totalIncome += t.amount;
        }

        if (t.type === "debit") {
          totalExpense += t.amount;

          // Daily expense (line chart)
          const day = d.getDate();
          dailyExpenseMap[day] = (dailyExpenseMap[day] || 0) + t.amount;

          // Category summary (pie chart)
          categorySummary[t.category] = (categorySummary[t.category] || 0) + t.amount;

          // Mode summary (bar chart)
          modeSummary[t.mode] += t.amount;
        }
      }
    });

    // Build full daily chart (fill missing days with 0)
    const daysInMonth = new Date(year, month, 0).getDate();
    const dailyExpense = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const amount = dailyExpenseMap[day] || 0;
      dailyExpense.push({ day, amount });

      // Highest spending day
      if (amount > highestSpendingDay.amount) {
        highestSpendingDay = {
          date: `${year}-${month}-${day}`,
          amount,
        };
      }
    }

    // Highest spending category
    let topCategory = { category: null, amount: 0 };
    Object.entries(categorySummary).forEach(([cat, amount]) => {
      if (amount > topCategory.amount) {
        topCategory = { category: cat, amount };
      }
    });

    // Response
    res.json({
      period: {
        month,
        year,
        from: startDate,
        to: endDate,
      },
      summary: {
        totalIncome,
        totalExpense,
        savings: totalIncome - totalExpense,
      },
      charts: {
        dailyExpense,           // line chart data
        categoryExpense: categorySummary,  // pie chart data
        modeExpense: modeSummary,          // bar chart data
      },
      insights: {
        highestSpendingDay: highestSpendingDay.amount > 0 ? highestSpendingDay : null,
        topCategory: topCategory.amount > 0 ? topCategory : null,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to generate monthly report",
      error: error.message,
    });
  }
};
