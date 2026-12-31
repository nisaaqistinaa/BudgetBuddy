/* BudgetBuddy — Sample Data & Configuration (Malaysian Ringgit - RM) */
(function () {
  window.BudgetBuddy = window.BudgetBuddy || {};

  const CURRENCY = {
    code: "MYR",
    symbol: "RM ",
    name: "Malaysian Ringgit",
  };

  const EXPENSE_CATEGORIES = [
    { name: "Food", color: "#1d4ed8" },
    { name: "Transport", color: "#2563eb" },
    { name: "Shopping", color: "#3b82f6" },
    { name: "Bills", color: "#0284c7" },
    { name: "Education", color: "#60a5fa" },
    { name: "Others", color: "#64748b" },
  ];

  const INCOME_CATEGORIES = [
    { name: "Salary", color: "#1d4ed8" },
    { name: "Freelance", color: "#0284c7" },
    { name: "Allowance", color: "#2563eb" },
    { name: "Bonus", color: "#3b82f6" },
    { name: "Investments", color: "#60a5fa" },
    { name: "Others", color: "#64748b" },
  ];

  const BASE_MONTHS = [
    "2026-07",
    "2026-08",
    "2026-09",
    "2026-10",
    "2026-11",
    "2026-12",
  ];

  const PAGE_META = {
    dashboard: {
      title: "Hi Nisa Qistina",
      subtitle: "Welcome back to BudgetBuddy – here is your monthly financial summary",
    },
    income: {
      title: "Income",
      subtitle: "Add, edit, or delete your monthly income records in RM",
    },
    expenses: {
      title: "Expenses",
      subtitle: "Track, edit, and categorize your spending across Food, Transport, Shopping, Bills, Education & Others",
    },
    budget: {
      title: "Monthly Budget",
      subtitle: "Plan category spending limits in RM and monitor usage live",
    },
    savings: {
      title: "Savings Goals",
      subtitle: "Stay on track toward your emergency fund and milestones",
    },
    reports: {
      title: "Reports",
      subtitle: "Visual insights calculated dynamically from your transaction records",
    },
    tips: {
      title: "Financial Tips",
      subtitle: "Practical strategies to strengthen your monthly budget",
    },
  };

  function createSampleData() {
    return {
      selectedMonth: "2026-12",
      savedTips: ["tip-1", "tip-4"],
      monthlyLimit: 3680,
      budgets: {
        Food: 750,
        Transport: 380,
        Shopping: 500,
        Bills: 1350,
        Education: 400,
        Others: 300,
      },
      goals: [
        {
          id: "goal-1",
          name: "Emergency Fund (6 Months)",
          category: "Safety",
          target: 18000,
          current: 11200,
          deadline: "2027-06-30",
        },
        {
          id: "goal-2",
          name: "Japan Holiday Trip",
          category: "Travel",
          target: 7500,
          current: 4250,
          deadline: "2027-10-15",
        },
        {
          id: "goal-3",
          name: "Postgraduate / Courses",
          category: "Education",
          target: 5000,
          current: 2800,
          deadline: "2027-08-31",
        },
        {
          id: "goal-4",
          name: "Laptop Upgrade",
          category: "Tech",
          target: 4500,
          current: 3600,
          deadline: "2027-03-31",
        },
        {
          id: "goal-5",
          name: "Home Down Payment",
          category: "Home",
          target: 45000,
          current: 16500,
          deadline: "2029-12-31",
        },
        {
          id: "goal-6",
          name: "ASB / Index Savings",
          category: "Investment",
          target: 10000,
          current: 5400,
          deadline: "2027-12-31",
        },
      ],
      transactions: [
        // ===== DECEMBER 2026 (RM) =====
        { id: "tx-1201", type: "income", title: "Monthly Salary", category: "Salary", amount: 4800, date: "2026-12-01", status: "Received" },
        { id: "tx-1202", type: "income", title: "UI Design Freelance Project", category: "Freelance", amount: 950, date: "2026-12-12", status: "Received" },
        { id: "tx-1203", type: "income", title: "Year-End Bonus", category: "Bonus", amount: 600, date: "2026-12-22", status: "Received" },

        { id: "tx-1204", type: "expense", title: "Apartment Rent & Maintenance", category: "Bills", amount: 950, date: "2026-12-02", payment: "Bank Transfer" },
        { id: "tx-1205", type: "expense", title: "TNB Electricity & Water Bill", category: "Bills", amount: 148.5, date: "2026-12-04", payment: "Debit Card" },
        { id: "tx-1206", type: "expense", title: "Unifi Home Fibre Internet", category: "Bills", amount: 129, date: "2026-12-05", payment: "Bank Transfer" },
        { id: "tx-1207", type: "expense", title: "Weekly Groceries – Lotus's", category: "Food", amount: 186.4, date: "2026-12-07", payment: "Debit Card" },
        { id: "tx-1208", type: "expense", title: "MRT Monthly Pass (My50)", category: "Transport", amount: 50, date: "2026-12-08", payment: "E-Wallet" },
        { id: "tx-1209", type: "expense", title: "Online UX Bootcamp Module", category: "Education", amount: 220, date: "2026-12-10", payment: "Credit Card" },
        { id: "tx-1210", type: "expense", title: "Dinner with Family", category: "Food", amount: 142, date: "2026-12-13", payment: "Credit Card" },
        { id: "tx-1211", type: "expense", title: "Workwear & Shoes", category: "Shopping", amount: 268, date: "2026-12-15", payment: "Credit Card" },
        { id: "tx-1212", type: "expense", title: "Petrol Refill (RON95)", category: "Transport", amount: 120, date: "2026-12-16", payment: "E-Wallet" },
        { id: "tx-1213", type: "expense", title: "Groceries & Lunch Prep", category: "Food", amount: 164.8, date: "2026-12-18", payment: "Debit Card" },
        { id: "tx-1214", type: "expense", title: "Reference Books & Notes", category: "Education", amount: 95, date: "2026-12-19", payment: "Debit Card" },
        { id: "tx-1215", type: "expense", title: "Grab Rides & Tolls", category: "Transport", amount: 88.6, date: "2026-12-20", payment: "E-Wallet" },
        { id: "tx-1216", type: "expense", title: "Birthday Gift for Friend", category: "Shopping", amount: 135, date: "2026-12-21", payment: "E-Wallet" },
        { id: "tx-1217", type: "expense", title: "Coffee & Bakery Treats", category: "Food", amount: 72.5, date: "2026-12-24", payment: "Cash" },
        { id: "tx-1218", type: "expense", title: "Pharmacy & Miscellaneous", category: "Others", amount: 118, date: "2026-12-27", payment: "Debit Card" },

        // ===== NOVEMBER 2026 (RM) =====
        { id: "tx-1101", type: "income", title: "Monthly Salary", category: "Salary", amount: 4800, date: "2026-11-01", status: "Received" },
        { id: "tx-1102", type: "income", title: "Logo & Brand Refresh", category: "Freelance", amount: 750, date: "2026-11-15", status: "Received" },
        { id: "tx-1103", type: "expense", title: "Rent, TNB & Unifi Bills", category: "Bills", amount: 1235, date: "2026-11-03", payment: "Bank Transfer" },
        { id: "tx-1104", type: "expense", title: "Groceries & Dining Out", category: "Food", amount: 618, date: "2026-11-12", payment: "Debit Card" },
        { id: "tx-1105", type: "expense", title: "Petrol, Tolls & MRT", category: "Transport", amount: 265, date: "2026-11-14", payment: "E-Wallet" },
        { id: "tx-1106", type: "expense", title: "11.11 Essentials Sale", category: "Shopping", amount: 390, date: "2026-11-11", payment: "Credit Card" },
        { id: "tx-1107", type: "expense", title: "Workshop Registration", category: "Education", amount: 180, date: "2026-11-19", payment: "Debit Card" },
        { id: "tx-1108", type: "expense", title: "Clinic & Others", category: "Others", amount: 145, date: "2026-11-24", payment: "Cash" },

        // ===== OCTOBER 2026 (RM) =====
        { id: "tx-1001", type: "income", title: "Monthly Salary", category: "Salary", amount: 4700, date: "2026-10-01", status: "Received" },
        { id: "tx-1002", type: "income", title: "Website Maintenance", category: "Freelance", amount: 620, date: "2026-10-18", status: "Received" },
        { id: "tx-1003", type: "expense", title: "Rent & Utility Bills", category: "Bills", amount: 1210, date: "2026-10-03", payment: "Bank Transfer" },
        { id: "tx-1004", type: "expense", title: "Food & Groceries", category: "Food", amount: 582, date: "2026-10-13", payment: "Debit Card" },
        { id: "tx-1005", type: "expense", title: "Fuel & Public Transport", category: "Transport", amount: 242, date: "2026-10-16", payment: "E-Wallet" },
        { id: "tx-1006", type: "expense", title: "Skincare & Clothing", category: "Shopping", amount: 295, date: "2026-10-21", payment: "Credit Card" },
        { id: "tx-1007", type: "expense", title: "Certification Prep Book", category: "Education", amount: 145, date: "2026-10-10", payment: "Debit Card" },
        { id: "tx-1008", type: "expense", title: "Outing & Donations", category: "Others", amount: 168, date: "2026-10-25", payment: "E-Wallet" },

        // ===== SEPTEMBER 2026 (RM) =====
        { id: "tx-0901", type: "income", title: "Monthly Salary", category: "Salary", amount: 4700, date: "2026-09-01", status: "Received" },
        { id: "tx-0902", type: "income", title: "Dividend Distribution", category: "Investments", amount: 240, date: "2026-09-20", status: "Received" },
        { id: "tx-0903", type: "income", title: "Poster Design Job", category: "Freelance", amount: 480, date: "2026-09-24", status: "Received" },
        { id: "tx-0904", type: "expense", title: "Rent & Utility Bills", category: "Bills", amount: 1240, date: "2026-09-02", payment: "Bank Transfer" },
        { id: "tx-0905", type: "expense", title: "Groceries & Restaurants", category: "Food", amount: 645, date: "2026-09-14", payment: "Credit Card" },
        { id: "tx-0906", type: "expense", title: "Car Service & Fuel", category: "Transport", amount: 340, date: "2026-09-18", payment: "Debit Card" },
        { id: "tx-0907", type: "expense", title: "Running Shoes", category: "Shopping", amount: 320, date: "2026-09-22", payment: "Credit Card" },
        { id: "tx-0908", type: "expense", title: "Language Class Fee", category: "Education", amount: 250, date: "2026-09-09", payment: "Bank Transfer" },
        { id: "tx-0909", type: "expense", title: "Weekend Cinema & Misc", category: "Others", amount: 175, date: "2026-09-27", payment: "E-Wallet" },

        // ===== AUGUST 2026 (RM) =====
        { id: "tx-0801", type: "income", title: "Monthly Salary", category: "Salary", amount: 4600, date: "2026-08-01", status: "Received" },
        { id: "tx-0802", type: "income", title: "Social Media Freelance", category: "Freelance", amount: 700, date: "2026-08-19", status: "Received" },
        { id: "tx-0803", type: "expense", title: "Rent & Monthly Bills", category: "Bills", amount: 1228, date: "2026-08-02", payment: "Bank Transfer" },
        { id: "tx-0804", type: "expense", title: "Groceries & Cafes", category: "Food", amount: 604, date: "2026-08-15", payment: "Debit Card" },
        { id: "tx-0805", type: "expense", title: "Petrol & Rideshare", category: "Transport", amount: 278, date: "2026-08-17", payment: "E-Wallet" },
        { id: "tx-0806", type: "expense", title: "Desk Accessories", category: "Shopping", amount: 245, date: "2026-08-21", payment: "Credit Card" },
        { id: "tx-0807", type: "expense", title: "Online Course Renewal", category: "Education", amount: 165, date: "2026-08-11", payment: "Credit Card" },
        { id: "tx-0808", type: "expense", title: "Health & Leisure", category: "Others", amount: 192, date: "2026-08-24", payment: "Cash" },

        // ===== JULY 2026 (RM) =====
        { id: "tx-0701", type: "income", title: "Monthly Salary", category: "Salary", amount: 4600, date: "2026-07-01", status: "Received" },
        { id: "tx-0702", type: "income", title: "Side Project Income", category: "Freelance", amount: 520, date: "2026-07-16", status: "Received" },
        { id: "tx-0703", type: "expense", title: "Rent & Utility Bills", category: "Bills", amount: 1215, date: "2026-07-02", payment: "Bank Transfer" },
        { id: "tx-0704", type: "expense", title: "Groceries & Takeout", category: "Food", amount: 570, date: "2026-07-14", payment: "Debit Card" },
        { id: "tx-0705", type: "expense", title: "Fuel & Transit Pass", category: "Transport", amount: 230, date: "2026-07-19", payment: "E-Wallet" },
        { id: "tx-0706", type: "expense", title: "Mid-Year Shopping", category: "Shopping", amount: 310, date: "2026-07-23", payment: "Credit Card" },
        { id: "tx-0707", type: "expense", title: "Stationery & E-Books", category: "Education", amount: 120, date: "2026-07-09", payment: "Debit Card" },
        { id: "tx-0708", type: "expense", title: "Entertainment & Misc", category: "Others", amount: 158, date: "2026-07-26", payment: "Credit Card" },
      ],
    };
  }

  const FINANCIAL_TIPS = [
    {
      id: "tip-1",
      topic: "Budgeting",
      title: "Try the 50/30/20 Monthly Rule",
      body: "Split your monthly income into 50% essentials (bills, food, transport), 30% wants (shopping, outings), and 20% savings so every ringgit has a clear purpose.",
      action: "Keep Bills, Food, and Transport around half of your net income.",
    },
    {
      id: "tip-2",
      topic: "Saving",
      title: "Pay Yourself First on Payday",
      body: "Treat savings like a mandatory monthly bill. Transfer 15–20% into your emergency fund or savings account right after your salary arrives.",
      action: "Automate a payday transfer before discretionary spending starts.",
    },
    {
      id: "tip-3",
      topic: "Spending",
      title: "Review Bills & Subscriptions Quarterly",
      body: "Small monthly streaming and app renewals quietly add up over a year. Cancel services you rarely use and redirect the RM saved to your goals.",
      action: "Check every recurring payment under your Bills category.",
    },
    {
      id: "tip-4",
      topic: "Saving",
      title: "Build a 3–6 Month Emergency Cushion",
      body: "A dedicated emergency buffer protects you from unexpected car repairs, clinic visits, or income gaps without turning to high-interest debt.",
      action: "Aim for 3× your average monthly expenses as your first milestone.",
    },
    {
      id: "tip-5",
      topic: "Spending",
      title: "Use the 48-Hour Pause Rule",
      body: "Before buying non-essential Shopping items above RM 150, save the item and wait two days. Most impulse buys lose their urge after a short pause.",
      action: "Keep a wishlist and review it once a week on Sunday.",
    },
    {
      id: "tip-6",
      topic: "Budgeting",
      title: "Plan for Annual Costs Early",
      body: "Road tax, insurance, and holiday expenses can disrupt a monthly budget. Divide the yearly total by 12 and set aside a small amount monthly.",
      action: "List upcoming annual costs and track them inside Savings Goals.",
    },
    {
      id: "tip-7",
      topic: "Investing",
      title: "Stay Consistent with Long-Term Savings",
      body: "Once your emergency cushion is progressing well, consistent monthly deposits into low-risk savings or diversified funds help build steady growth.",
      action: "Pick a realistic monthly RM amount you can keep contributing.",
    },
    {
      id: "tip-8",
      topic: "Spending",
      title: "Plan Weekly Meals Before Grocery Runs",
      body: "Food is one of the easiest categories to optimize. Planning 4–5 meals before shopping cuts food waste and reduces last-minute delivery fees.",
      action: "Check your pantry first and stick to a simple shopping list.",
    },
    {
      id: "tip-9",
      topic: "Budgeting",
      title: "Do a 5-Minute Sunday Check-In",
      body: "Checking your remaining balance and category progress each Sunday prevents end-of-month surprises and helps you adjust early.",
      action: "Review Dashboard and Expenses every Sunday evening.",
    },
  ];

  window.BudgetBuddy.data = {
    CURRENCY,
    EXPENSE_CATEGORIES,
    INCOME_CATEGORIES,
    BASE_MONTHS,
    PAGE_META,
    FINANCIAL_TIPS,
    createSampleData,
  };
})();
