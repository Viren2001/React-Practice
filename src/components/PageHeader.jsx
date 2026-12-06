import { motion } from "framer-motion";
import { DURATION, EASE } from "../utils/motionPresets";

function PageHeader({ title, subtitle, eyebrow = "ExoVault", actions }) {
  return (
    <motion.header
      className="page-header-row"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.normal, ease: EASE.out }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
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
    </motion.header>
  );
}

export default PageHeader;
