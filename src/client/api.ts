import type { Result } from "../result";

/**
 * The API client: one typed function per endpoint of the lost and found
 * service. Each one builds the URL, sends the request through the `fetch` it
 * is given, turns a failure status into a Result error carrying the server's
 * message, and checks the shape of a successful body before returning it as a
 * typed value. Nothing untyped escapes this file.
 *
 * The fetch function is a parameter so the real page can pass the browser's
 * `fetch` and tests can pass a fake.
 *
 * URLs are RELATIVE ("items/5"), never absolute ("/items/5"), so the page
 * keeps working when it is served under a path prefix.
 */

/** The shape of `fetch`: the browser's own function has this type. */
export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

/** The date of an item. */
export type DateData = {
	day: number;
	month: number;
	year: number;
};

/** One item: an entry of GET /collection, and the body of POST /items and PUT /items/:tagNum. */
export type ItemData = {
	tagNum: number;
	description: string;
	typeOfItem: string;
	location: string;
	date: DateData;
	status: string;
};

/** The body of GET /summary. */
export type SummaryData = {
	total: number;
	lost: number;
	found: number;
	claimed: number;
};

// --- shape checking ----------------------------------------------------------
// checks JSON body

function fieldsOf(value: unknown): Record<string, unknown> | undefined {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		return undefined;
	}
	return Object.fromEntries(Object.entries(value));
}

// one field that must be a string
function stringField(fields: Record<string, unknown>, name: string): Result<string, string> {
	const value = fields[name];
	if (typeof value !== "string") {
		return { ok: false, error: "expected a string for " + name };
	}
	return { ok: true, value: value };
}

// one field that must be a finite number.
function numberField(fields: Record<string, unknown>, name: string): Result<number, string> {
	const value = fields[name];
	if (typeof value !== "number" || Number.isFinite(value) === false) {
		return { ok: false, error: "expected a number for " + name };
	}
	return { ok: true, value: value };
}

// checks that a value is a DateData
function toDate(value: unknown): Result<DateData, string> {
	const fields = fieldsOf(value);
	if (fields === undefined) {
		return { ok: false, error: "expected a date object" };
	}
	const day = numberField(fields, "day");
	const month = numberField(fields, "month");
	const year = numberField(fields, "year");
	if (day.ok === false) {
		return day;
	}
	if (month.ok === false) {
		return month;
	}
	if (year.ok === false) {
		return year;
	}
	return { ok: true, value: { day: day.value, month: month.value, year: year.value } };
}

// checks that a value is a ItemData
function toItem(value: unknown): Result<ItemData, string> {
	const fields = fieldsOf(value);
	if (fields === undefined) {
		return { ok: false, error: "expected an item object" };
	}
	const tagNum = numberField(fields, "tagNum");
	const description = stringField(fields, "description");
	const typeOfItem = stringField(fields, "typeOfItem");
	const location = stringField(fields, "location");
	const date = toDate(fields.date);
	const status = stringField(fields, "status");
	if (tagNum.ok === false) {
		return tagNum;
	}
	if (description.ok === false) {
		return description;
	}
	if (typeOfItem.ok === false) {
		return typeOfItem;
	}
	if (location.ok === false) {
		return location;
	}
	if (date.ok === false) {
		return date;
	}
	if (status.ok === false) {
		return status;
	}
	return {
		ok: true,
		value: {
			tagNum: tagNum.value,
			description: description.value,
			typeOfItem: typeOfItem.value,
			location: location.value,
			date: date.value,
			status: status.value,
		},
	};
}

// Checks that a value is a SummaryData.
function toSummary(value: unknown): Result<SummaryData, string> {
	const fields = fieldsOf(value);
	if (fields === undefined) {
		return { ok: false, error: "expected a summary object" };
	}
	const total = numberField(fields, "total");
	const lost = numberField(fields, "lost");
	const found = numberField(fields, "found");
	const claimed = numberField(fields, "claimed");
	if (total.ok === false) {
		return total;
	}
	if (lost.ok === false) {
		return lost;
	}
	if (found.ok === false) {
		return found;
	}
	if (claimed.ok === false) {
		return claimed;
	}
	return { ok: true, value: { total: total.value, lost: lost.value, found: found.value, claimed: claimed.value } };
}

// Checks every element of a JSON array as an item, stopping at the first bad one
function toItemList(value: unknown): Result<ItemData[], string> {
	if (Array.isArray(value) === false) {
		return { ok: false, error: "expected a list" };
	}
	const items: ItemData[] = [];
	for (const element of Object.values(value)) {
		const item = toItem(element);
		if (item.ok === false) {
			return item;
		}
		items.push(item.value);
	}
	return { ok: true, value: items };
}

// --- talking to the service --------------------------------------------------

// A response's body, parsed as JSON
async function bodyOf(response: Response): Promise<unknown> {
	try {
		return await response.json();
	} catch {
		return undefined;
	}
}

// The error message a failure response carries.
function failureMessage(status: number, body: unknown): string {
	const fields = fieldsOf(body);
	if (fields !== undefined && typeof fields.error === "string") {
		return fields.error;
	}
	return "the service answered with status " + status;
}

async function getJson(fetchLike: FetchLike, url: string, init?: RequestInit): Promise<Result<unknown, string>> {
	try {
		const response = await fetchLike(url, init);
		const body = await bodyOf(response);
		if (response.ok === false) {
			return { ok: false, error: failureMessage(response.status, body) };
		}
		return { ok: true, value: body };
	} catch (error) {
		return { ok: false, error: "could not reach the service: " + String(error) };
	}
}

// --- the endpoints -------------------------------------------------------------

// GET /collection: the items, optionally filtered.
export async function getItems(
	fetchLike: FetchLike,
	location: string,
	type: string,
): Promise<Result<ItemData[], string>> {
	const params = new URLSearchParams();
	if (location !== "") {
		params.set("location", location);
	}
	if (type !== "") {
		params.set("type", type);
	}
	const query = params.toString();
	const body = await getJson(fetchLike, query === "" ? "collection" : "collection?" + query);
	if (body.ok === false) {
		return body;
	}
	return toItemList(body.value);
}

// GET /collection/sorted: every item, newest first.
export async function getSortedItems(fetchLike: FetchLike): Promise<Result<ItemData[], string>> {
	const body = await getJson(fetchLike, "collection/sorted");
	if (body.ok === false) {
		return body;
	}
	return toItemList(body.value);
}

// POST /items: adds an item.
export async function addItem(fetchLike: FetchLike, item: ItemData): Promise<Result<ItemData, string>> {
	const init: RequestInit = {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(item),
	};
	const body = await getJson(fetchLike, "items", init);

	if (body.ok === false) {
		return body;
	}
	return toItem(body.value);
}

// PUT /items/:tagNum: changes an item's status.
export async function updateStatus(
	fetchLike: FetchLike,
	tagNum: number,
	status: string,
): Promise<Result<ItemData, string>> {
	const init: RequestInit = {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ status: status }),
	};
	const body = await getJson(fetchLike, "items/" + encodeURIComponent(String(tagNum)), init);

	if (body.ok === false) {
		return body;
	}
	return toItem(body.value);
}

// GET /summary: how many items there are, in total and per status.
export async function getSummary(fetchLike: FetchLike): Promise<Result<SummaryData, string>> {
	const body = await getJson(fetchLike, "summary");
	if (body.ok === false) {
		return body;
	}
	return toSummary(body.value);
}
