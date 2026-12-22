/** Page heading in the landing page's style. A title given as an array is set one line per item. */
function PageHeader({ title, subtitle, eyebrow = "ExoVault", actions }) {
  const lines = Array.isArray(title) ? title : [title];
  return (
    <header className="page-header-row">
      <div className="page-header-copy">
        {eyebrow && (
          <div className="page-eyebrow">
            <span className="page-eyebrow-rule" aria-hidden="true" />
            <span>{eyebrow}</span>
          </div>
        )}
        <h1 className="page-title">
          {lines.map((line, index) => (
            <span className="page-title-line" key={index}>
              <span>{line}</span>
            </span>
          ))}
        </h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </header>
  );
}

export default PageHeader;
