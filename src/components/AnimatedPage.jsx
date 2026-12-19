export default function AnimatedPage({ children, className = "" }) {
  return (
    <div className={className} style={{ width: "100%", minHeight: "100%" }}>
      {children}
    </div>
  );
}
