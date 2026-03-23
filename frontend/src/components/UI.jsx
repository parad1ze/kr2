import styles from './UI.module.css';

export function Button({ children, variant = 'primary', size = 'md', loading, ...props }) {
  return (
    <button
      className={`${styles.btn} ${styles[variant]} ${styles[size]}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <span className={styles.spinner} /> : children}
    </button>
  );
}

export function Card({ children, className = '', ...props }) {
  return (
    <div className={`${styles.card} ${className}`} {...props}>
      {children}
    </div>
  );
}

export function Input({ label, error, ...props }) {
  return (
    <div className={styles.inputGroup}>
      {label && <label className={styles.label}>{label}</label>}
      <input className={error ? styles.inputError : ''} {...props} />
      {error && <span className={styles.errorMsg}>{error}</span>}
    </div>
  );
}

export function Select({ label, error, children, ...props }) {
  return (
    <div className={styles.inputGroup}>
      {label && <label className={styles.label}>{label}</label>}
      <select className={error ? styles.inputError : ''} {...props}>
        {children}
      </select>
      {error && <span className={styles.errorMsg}>{error}</span>}
    </div>
  );
}

export function Textarea({ label, error, ...props }) {
  return (
    <div className={styles.inputGroup}>
      {label && <label className={styles.label}>{label}</label>}
      <textarea className={error ? styles.inputError : ''} rows={3} {...props} />
      {error && <span className={styles.errorMsg}>{error}</span>}
    </div>
  );
}

export function Modal({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3>{title}</h3>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>
        <div className={styles.modalBody}>{children}</div>
      </div>
    </div>
  );
}

export function Alert({ type = 'error', children }) {
  return <div className={`${styles.alert} ${styles[`alert_${type}`]}`}>{children}</div>;
}

export function Badge({ role }) {
  const colors = {
    admin: { bg: 'rgba(255,85,85,0.12)', color: '#ff5555', border: 'rgba(255,85,85,0.3)' },
    seller: { bg: 'rgba(255,170,71,0.12)', color: '#ffaa47', border: 'rgba(255,170,71,0.3)' },
    user: { bg: 'rgba(71,255,154,0.12)', color: '#47ff9a', border: 'rgba(71,255,154,0.3)' },
  };
  const c = colors[role] || colors.user;
  return (
    <span style={{
      fontSize: '11px', fontWeight: 600, padding: '2px 8px',
      borderRadius: '20px', border: `1px solid ${c.border}`,
      background: c.bg, color: c.color, textTransform: 'uppercase',
      letterSpacing: '0.5px',
    }}>
      {role}
    </span>
  );
}
