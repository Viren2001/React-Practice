function PageHeader({ title, subtitle, eyebrow = "ExoVault", actions }) {
  return (
    <header className="page-header-row">
      <div className="page-header-copy">
        {eyebrow && (
          <div className="page-eyebrow">
            <span className="page-eyebrow-rule" aria-hidden="true" />
            <span>{eyebrow}</span>
          </div>
        )}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </header>
  );
}

export default PageHeader;
