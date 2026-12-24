const formatters = new Map<string, Intl.NumberFormat>();

/** Creating a formatter is slow (more so on phones), so each one is reused. */
export function numberFormat(locale: string, options: Intl.NumberFormatOptions) {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = formatters.get(key);
  if (!formatter)
    formatters.set(key, (formatter = new Intl.NumberFormat(locale, options)));
  return formatter;
}

const dateFormatters = new Map<string, Intl.DateTimeFormat>();

export function dateFormat(locale: string, options: Intl.DateTimeFormatOptions) {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = dateFormatters.get(key);
  if (!formatter)
    dateFormatters.set(
      key,
      (formatter = new Intl.DateTimeFormat(locale, options)),
    );
  return formatter;
}
