import React, { useState } from 'react';

/**
 * Función utilitaria para obtener el texto compacto de un monto
 */
export function formatCompactNumber(val, currency = 'CRC') {
  const sym = currency === 'USD' ? '$' : '₡';
  const num = Number(val) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  // Menos de 6 dígitos (< 100,000): Formato exacto estándar
  if (abs < 100000) {
    return `${sign}${sym} ${Math.round(abs).toLocaleString('es-CR')}`;
  }

  // Entre 100,000 y 999,999 (6 dígitos): Mostrar en "k" (ej: ₡ 500k)
  if (abs < 1000000) {
    const kVal = Math.round(abs / 1000);
    return `${sign}${sym} ${kVal}k`;
  }

  // 1,000,000 o más (7+ dígitos): Mostrar en "M" (ej: ₡ 1.49M)
  const mVal = (abs / 1000000).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
  return `${sign}${sym} ${mVal}M`;
}

/**
 * Componente que muestra montos compactos si tienen 6+ dígitos,
 * y permite hacer clic/tocar para ver el monto exacto completo.
 */
export function CompactMoney({
  val,
  currency = 'CRC',
  className = '',
  style = {},
  prefix = '',
  suffix = '',
  title = ''
}) {
  const [showExact, setShowExact] = useState(false);
  const num = Number(val) || 0;
  const abs = Math.abs(num);
  const sym = currency === 'USD' ? '$' : '₡';
  const sign = num < 0 ? '-' : '';

  const exactFormatted = `${sign}${sym} ${Math.round(abs).toLocaleString('es-CR')}`;
  const compactFormatted = formatCompactNumber(num, currency);
  const isLarge = abs >= 100000;

  const handleToggle = (e) => {
    if (isLarge) {
      e.stopPropagation();
      setShowExact(prev => !prev);
    }
  };

  return (
    <span
      className={className}
      onClick={isLarge ? handleToggle : undefined}
      title={isLarge ? `${exactFormatted} (toca para alternar exacto/resumido)` : (title || exactFormatted)}
      style={{
        cursor: isLarge ? 'pointer' : 'default',
        display: 'inline-flex',
        alignItems: 'baseline',
        gap: '2px',
        borderBottom: isLarge && !showExact ? '1px dotted rgba(255, 255, 255, 0.25)' : 'none',
        transition: 'all 0.15s ease',
        ...style
      }}
    >
      {prefix}
      <span>{showExact ? exactFormatted : compactFormatted}</span>
      {suffix}
    </span>
  );
}
