/** "Spent 450 on coffee" is typed, then its words drop into the ledger row they become. */
const WORDS = [
  { text: "Spent" },
  { text: "450", slot: "amount" },
  { text: "on" },
  { text: "coffee", slot: "merchant" },
];

export default function SentenceScene() {
  return (
    <section className="lp-sentence" id="logging" data-tone="ink">
      <div className="lp-sentence-stage">
        <div className="lp-sentence-head">
          <p className="lp-label">Logging</p>
          <p className="lp-body">
            Type it the way you would say it. ExoVault picks out the amount, the merchant and the
            category, and you check it before it saves.
          </p>
        </div>

        <p className="lp-sentence-text" aria-label="Spent 450 on coffee">
          {WORDS.map(({ text, slot }) => (
            <span key={text} className="lp-word" data-word={slot || "filler"} aria-hidden="true">
              {[...text].map((char, i) => (
                <span key={i} className="lp-char">{char}</span>
              ))}
            </span>
          ))}
        </p>

        <div className="lp-entry" aria-label="Resulting entry: coffee, Food, today, ₹450">
          <div className="lp-entry-row" aria-hidden="true">
            <div className="lp-entry-cell">
              <span className="lp-entry-key">Merchant</span>
              <span className="lp-entry-val"><span data-slot="merchant">coffee</span></span>
            </div>
            <div className="lp-entry-cell">
              <span className="lp-entry-key">Category</span>
              <span className="lp-entry-val" data-entry-pop><i className="lp-chip" />Food</span>
            </div>
            <div className="lp-entry-cell">
              <span className="lp-entry-key">Date</span>
              <span className="lp-entry-val" data-entry-pop>Today</span>
            </div>
            <div className="lp-entry-cell lp-entry-cell--end">
              <span className="lp-entry-key">Amount</span>
              <span className="lp-entry-val">
                <span data-entry-pop>₹</span><span data-slot="amount">450</span>
              </span>
            </div>
          </div>
          <div className="lp-entry-total" aria-hidden="true">
            <span>December so far, of ₹30,000</span>
            <span className="lp-entry-bar"><i data-entry-bar /></span>
            <strong data-entry-total>₹18,420</strong>
          </div>
        </div>
      </div>
    </section>
  );
}
