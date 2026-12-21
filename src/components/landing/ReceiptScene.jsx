// Where each slip starts: x and y from 0 to 1 across the stage, then its angle.
const SLIPS = [
  { name: "Groceries", cat: "Food", amount: 1845, at: [0.04, 0.1, -14] },
  { name: "Metro card", cat: "Transport", amount: 500, at: [0.45, 0.05, 9] },
  { name: "Internet", cat: "Bills", amount: 1199, at: [0.92, 0.14, -7] },
  { name: "Pharmacy", cat: "Health", amount: 385, at: [0.12, 0.72, 12] },
  { name: "Coffee", cat: "Food", amount: 450, at: [0.5, 0.82, -5] },
  { name: "Movie night", cat: "Entertainment", amount: 760, at: [0.94, 0.7, 16] },
  { name: "Cab home", cat: "Transport", amount: 320, at: [0.62, 0.36, 14] },
  { name: "Electricity", cat: "Bills", amount: 2140, at: [1, 0.46, -14] },
];
const TOTAL = SLIPS.reduce((sum, slip) => sum + slip.amount, 0);
const rupees = (value) => `₹${value.toLocaleString("en-IN")}`;

export default function ReceiptScene() {
  return (
    <section className="lp-receipts" data-tone="paper">
      <div className="lp-receipts-stage">
        <div className="lp-receipts-copy">
          <h2 className="lp-h2">
            <span className="lp-mask" data-receipt-before><span>A month is a pile</span></span>
            <span className="lp-mask" data-receipt-before><span>of small receipts.</span></span>
          </h2>
          <p className="lp-h2" data-receipt-after-wrap>
            <span className="lp-mask" data-receipt-after><span>Until it is</span></span>
            <span className="lp-mask" data-receipt-after><span>one clear list.</span></span>
          </p>
        </div>

        <div className="lp-receipt">
          {SLIPS.map(({ name, cat, amount, at }) => (
            <div key={name} className="lp-slip" data-slip={at.join(",")}>
              <span><b>{name}</b><small>{cat}</small></span>
              <span>{rupees(amount)}</span>
            </div>
          ))}
          <div className="lp-receipt-total" data-receipt-total>
            <span>{SLIPS.length} entries</span>
            <strong data-receipt-sum={TOTAL}>{rupees(TOTAL)}</strong>
          </div>
        </div>
      </div>
    </section>
  );
}
