import type { DateData, ItemData, SummaryData } from "../client/api";

/**
 * The label of one item in the list.
 * "#1 black phone (Device) - Library - 2026-11-20 - Lost"
 */
export function itemText(item: ItemData): string {
	const date = item.date.year + "-" + item.date.month + "-" + item.date.day;
	return `# ${item.tagNum} (${item.description}) - ${item.typeOfItem} - ${item.location} - ${date} - ${item.status}`;
}

/**
 * The summary line.
 * "Total: 2 | Lost: 1 | Found: 1 | Claimed: 0"
 */
export function summaryText(summary: SummaryData): string {
	return `Total: ${summary.total} | Lost: ${summary.lost} | Found: ${summary.found} | Claimed: ${summary.claimed}`;
}

export function dateFromInput(text: string): DateData | undefined {
	const parts = text.split("-");

	if (parts.length !== 3) {
		return undefined;
	}

	return { year: Number(parts[0]), month: Number(parts[1]), day: Number(parts[2]) };
}
