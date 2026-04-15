import ShapExplanation from '../components/Dashboard/ShapExplanation';

export default function ExplainPage() {
  return (
    <div>
      <div className="panel" style={{ marginBottom: 'var(--space-md)' }}>
        <div className="panel-header">
          <h3>🧠 How SHAP Explainability Works</h3>
        </div>
        <div className="panel-body" style={{ fontSize: '0.85rem', lineHeight: 1.8 }}>
          <p style={{ marginBottom: 16, color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--accent-cyan)' }}>SHAP (SHapley Additive exPlanations)</strong> is
            a game-theoretic approach that explains individual predictions by computing the contribution
            of each feature to the final output. Based on Shapley values from cooperative game theory,
            it provides mathematically fair attribution of feature importance.
          </p>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 16,
          }}>
            <div className="glass-card">
              <h4 style={{ color: 'var(--accent-cyan)', marginBottom: 8, fontSize: '0.9rem' }}>🎯 Local Explanations</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                Why was THIS specific traffic flagged as malicious? SHAP shows which features (e.g., high src_bytes,
                unusual service port) contributed most to that individual decision.
              </p>
            </div>
            <div className="glass-card">
              <h4 style={{ color: 'var(--accent-blue)', marginBottom: 8, fontSize: '0.9rem' }}>🌍 Global Importance</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                Across all predictions, which features matter most? TreeSHAP (optimized for Random Forest)
                efficiently computes feature importance across the entire dataset.
              </p>
            </div>
            <div className="glass-card">
              <h4 style={{ color: 'var(--accent-purple)', marginBottom: 8, fontSize: '0.9rem' }}>🔍 Trust & Transparency</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                Security analysts can validate model decisions, reducing false positives and accelerating
                incident response. If a prediction seems wrong, SHAP shows WHY the model made that decision.
              </p>
            </div>
          </div>
        </div>
      </div>

      <ShapExplanation />
    </div>
  );
}
