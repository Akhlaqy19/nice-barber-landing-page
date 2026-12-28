const fmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tehran" });
export const formatSlot = (iso: string) => fmt.format(new Date(iso));
