/**
 * Voucher Parser
 * Extrae montos, monedas, comercios, fechas y referencias de notificaciones bancarias
 * y comprobantes de compras (BAC, BNCR, BCR, Promerica, Davivienda, Uber, etc.)
 */

function cleanText(text) {
  if (!text) return '';
  return text
    .replace(/<[^>]*>/g, ' ') // Strip HTML
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normaliza un monto detectado a número flotante
 * Maneja formatos tipo "₡ 35.000,00" o "35,000.00" o "12 500.50"
 */
function parseAmount(amountStr) {
  if (!amountStr) return 0;
  let str = amountStr.replace(/[^\d.,]/g, '').trim();

  // Si tiene formato latino: 35.000,50 -> punto miles, coma decimal
  if (str.includes('.') && str.includes(',')) {
    if (str.lastIndexOf(',') > str.lastIndexOf('.')) {
      str = str.replace(/\./g, '').replace(',', '.');
    } else {
      str = str.replace(/,/g, '');
    }
  } else if (str.includes(',')) {
    // Si solo tiene comas: si tiene 2 dígitos al final puede ser decimal (ej 3500,50), si son 3 es miles (35,000)
    const parts = str.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      str = parts[0] + '.' + parts[1];
    } else {
      str = str.replace(/,/g, '');
    }
  } else if (str.includes('.')) {
    const parts = str.split('.');
    if (parts.length === 2 && parts[1].length === 3) {
      // 35.000 -> 35000
      str = str.replace(/\./g, '');
    }
  }

  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

/**
 * Detecta la moneda (CRC ₡ o USD $)
 */
function detectCurrency(text) {
  if (/₡|CRC|Colones|Col\./i.test(text)) return 'CRC';
  if (/\$|USD|Dólares|Dolares/i.test(text)) return 'USD';
  return 'CRC'; // Default estándar
}

/**
 * Detecta el banco o emisor
 */
function detectBank(text) {
  const t = text.toLowerCase();
  if (t.includes('bac') || t.includes('credomatic')) return 'BAC Credomatic';
  if (t.includes('banco nacional') || t.includes('bncr') || t.includes('bn móvil') || t.includes('bn movil')) return 'Banco Nacional';
  if (t.includes('banco de costa rica') || t.includes('bcr')) return 'BCR';
  if (t.includes('promerica')) return 'Banco Promerica';
  if (t.includes('davivienda')) return 'Davivienda';
  if (t.includes('scotiabank')) return 'Scotiabank';
  if (t.includes('uber eats')) return 'Uber Eats';
  if (t.includes('uber')) return 'Uber';
  if (t.includes('paypal')) return 'PayPal';
  if (t.includes('sinpe')) return 'SINPE Móvil';
  return 'Notificación Bancaria';
}

/**
 * Limpia y normaliza el nombre del comercio
 */
function normalizeMerchant(rawMerchant) {
  if (!rawMerchant) return 'Comercio no especificado';
  let m = rawMerchant
    .replace(/(comercio|establecimiento|destinatario|beneficiario|lugar|en|detalle|pago a):?/gi, '')
    .trim();

  // Limpiezas típicas de prefijos bancarios
  m = m.replace(/^(compra realizada en|compra en|transferencia a|transferencia realizada a|sinpe a|pago en|cargo en)/gi, '').trim();

  // Eliminar cola con montos o palabras de transacción
  m = m.replace(/\s*(?:por un monto|por la suma|por valor|con su tarjeta|el d[ií]a|a las|\bpor\b\s*[₡$]|monto:?).*$/gi, '').trim();

  // Eliminar códigos de terminal o números al final (ej "AUTOMERCADO 1234")
  m = m.replace(/\b\d{4,}\b/g, '').trim();

  if (!m) return 'Comercio';
  return m.charAt(0).toUpperCase() + m.slice(1);
}

/**
 * Función principal para analizar el texto o html de un voucher
 */
export function parseVoucherContent({ subject = '', body = '', from = '', date = new Date() }) {
  const combined = `${subject}\n${body}`;
  const clean = cleanText(combined);

  let amount = 0;
  let currency = detectCurrency(combined);
  let merchant = '';
  let reference = '';
  const bank = detectBank(from + ' ' + subject + ' ' + combined);

  // 1. Extraer Monto
  // Patrones: "Monto: ₡ 25,400.00", "Monto de la transacción: ₡4,250", "por un monto de ₡12,000", "Cargo por: $45.00", "₡35.000", "$ 12.99"
  const amountRegexes = [
    /(?:monto(?:\s*de\s*(?:la\s*)?transacci[oó]n)?|importe|total|por la suma de|cargo por|valor|debitado|pagó|pago de)[\s:]*([₡$]|CRC|USD)?\s*([\d.,\s]+)/i,
    /(?:monto|total)[\s:]+([₡$]|CRC|USD)?\s*([\d.,]+)/i,
    /([₡$]|CRC|USD)\s*([\d.,]+)/i,
    /([\d.,]+)\s*(?:colones|dólares|dolares|crc|usd)/i
  ];

  for (const regex of amountRegexes) {
    const match = combined.match(regex);
    if (match) {
      const detectedCurr = match[1] ? detectCurrency(match[1]) : currency;
      const detectedVal = match[2] || match[1];
      const parsed = parseAmount(detectedVal);
      if (parsed > 0) {
        amount = parsed;
        currency = detectedCurr;
        break;
      }
    }
  }

  // 2. Extraer Comercio / Establecimiento / Destinatario
  // A) Formato BAC en Asunto: "Notificación de transacción VINDI TIBAS 13-09-2026 - 07:27"
  const bacSubjectMatch = subject.match(/Notificaci[oó]n\s+de\s+transacci[oó]n\s+(.+?)(?:\s+\d{2}-\d{2}-\d{4}|\s*-\s*\d{2}:\d{2}|$)/i);
  if (bacSubjectMatch && bacSubjectMatch[1].trim()) {
    merchant = normalizeMerchant(bacSubjectMatch[1].trim());
  }

  // B) Formato en tabla del cuerpo: "Comercio: VINDI TIBAS"
  if (!merchant || merchant.length < 2) {
    const merchantTableMatch = combined.match(/Comercio[\s:]+([^\n\r<]{2,60})/i);
    if (merchantTableMatch) {
      merchant = normalizeMerchant(merchantTableMatch[1].trim());
    }
  }

  // C) Otros patrones comunes
  if (!merchant || merchant.length < 2) {
    const merchantRegexes = [
      /(?:establecimiento|negocio|proveedor|lugar)[\s:]+([^\n\r,.<>]+)/i,
      /(?:en|para|destinatario|beneficiario|a nombre de)[\s:]+([^\n\r,.<>]+)/i,
      /(?:compra realizada en|pago a|transferencia realizada a)[\s:]+([^\n\r,.<>]+)/i,
      /(?:Uber \*|Netflix\.com|Spotify|Didi|PedidosYa|Amazon|Apple\.com)/i
    ];

    for (const regex of merchantRegexes) {
      const match = combined.match(regex);
      if (match) {
        merchant = normalizeMerchant(match[1] || match[0]);
        break;
      }
    }
  }

  // Si no se encontró un comercio específico, deducir por el asunto
  if (!merchant || merchant.length < 2) {
    if (/uber/i.test(subject)) merchant = 'Uber';
    else if (/netflix/i.test(subject)) merchant = 'Netflix';
    else if (/spotify/i.test(subject)) merchant = 'Spotify';
    else if (/sinpe/i.test(subject)) merchant = 'Transferencia SINPE';
    else {
      // Tomar las primeras palabras significativas del asunto
      merchant = subject.replace(/(comprobante|notificaci[oó]n|aviso|de|compra|banco|tarjeta|transacci[oó]n)/gi, '').trim() || 'Comercio General';
    }
  }

  // 3. Extraer Número de Referencia o Autorización
  const explicitRefMatch = combined.match(/(?:referencia|no\.\s*de\s*referencia)[\s:#]+([A-Z0-9-]{4,25})/i);
  const authMatch = combined.match(/(?:autorizaci[oó]n|no\.\s*de\s*autorizaci[oó]n)[\s:#]+([A-Z0-9-]{4,25})/i);

  if (explicitRefMatch) {
    reference = explicitRefMatch[1].trim();
  } else if (authMatch) {
    reference = authMatch[1].trim();
  } else {
    const fallbackRef = combined.match(/(?:comprobante|num|no\.)[\s:#]+([0-9-]{4,25})/i);
    if (fallbackRef) {
      reference = fallbackRef[1].trim();
    } else {
      reference = 'REF-' + Math.random().toString(36).substring(2, 9).toUpperCase();
    }
  }

  // 4. Fecha
  let parsedDate = new Date();
  if (date) {
    const d = new Date(date);
    if (!isNaN(d.getTime())) {
      parsedDate = d;
    }
  }

  return {
    amount,
    currency,
    merchant,
    bank,
    reference,
    date: parsedDate.toISOString(),
    rawSubject: subject,
    rawSnippet: clean.slice(0, 200) + '...'
  };
}
