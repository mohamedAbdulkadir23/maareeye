import { useAuth } from '../context/AuthContext.jsx';

export function formatMoney(value, currency = 'USD') {
  const v = Number(value || 0);
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency', currency, maximumFractionDigits: 2,
    }).format(v);
  } catch {
    return `${currency} ${v.toFixed(2)}`;
  }
}

export default function Money({ value, currency }) {
  const { user } = useAuth();
  return <>{formatMoney(value, currency || user?.currency || 'USD')}</>;
}
