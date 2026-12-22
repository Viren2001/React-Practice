// Income and spending share one Firestore collection; income entries carry type: "income".
// Entries without a type are spending, which keeps every entry saved before income existed valid.

export const INCOME_TYPE = "income";

export const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Business",
  "Investments",
  "Rental",
  "Gifts",
  "Refunds",
  "Other income",
];

export const isIncome = (entry) => entry?.type === INCOME_TYPE;
