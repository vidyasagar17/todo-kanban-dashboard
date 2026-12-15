export default function ChartCard({ title, legend, actions, children }) {
  return (
    <div className="chart-card">
      <div className="chart-head">
        <h3>{title}</h3>
        {legend && (
          <div className="chart-legend">
            {legend.map(({ name, color }) => (
              <span key={name}>
                <i style={{ background: color }} />
                {name}
              </span>
            ))}
          </div>
        )}
        {actions}
      </div>
      {children}
    </div>
  );
}
