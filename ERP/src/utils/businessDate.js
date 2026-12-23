const fallbackZone = 'Asia/Kolkata';

export function selectBusinessZone(state) {
  const { currentCompany, organization } = state.auth || {};
  const shop = state.company?.selectedCompany || currentCompany;
  return shop?.timezone || shop?.timeZone || currentCompany?.timezone ||
    organization?.timezone || organization?.timeZone || fallbackZone;
}

// Add calendar days to the shop's local date, including across DST changes.
export function businessDate(zone = fallbackZone, days = 0, instant = new Date()) {
  let formatter;
  try {
    formatter = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
  } catch {
    return businessDate(fallbackZone, days, instant);
  }
  const parts = Object.fromEntries(formatter.formatToParts(instant).map(p => [p.type, Number(p.value)]));
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days)).toISOString().slice(0, 10);
}
