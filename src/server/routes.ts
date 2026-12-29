import { Date, Item, ItemType, type Location, type Status } from "../cwlf";
import { Result } from "../result";
import { fail, type HttpRequest, type HttpResponse, type Route, respond } from "./framework/router";
import { type AppService, saveCollection } from "./service";

/**
 * The route table mapping routes to handlers. Routes are tried in order
 * and the first match is used. Add a row for each of your endpoints.
 */

function toItemType(value: unknown): ItemType | undefined {
	if (value === "Device" || value === "Clothing" || value === "Bag/Wallet" || value === "Other") {
		return value;
	}
	return undefined;
}

function toLocation(value: unknown): Location | undefined {
	if (
		value === "Library" ||
		value === "UBC Nest" ||
		value === "Gym/Rec" ||
		value === "Restaurant" ||
		value === "Residence Hall" ||
		value === "Other"
	) {
		return value;
	}
	return undefined;
}

function toStatus(value: unknown): Status | undefined {
	if (value === "Lost" || value === "Found" || value === "Claimed") {
		return value;
	}
	return undefined;
}

function toWholeNumber(value: unknown): number | undefined {
	if (typeof value === "number" && Number.isInteger(value)) {
		return value;
	}
	return undefined;
}

function tagNumParam(text: string): Result<number, string> {
	const tagNum: number = Number(text);
	if (text === "" || !Number.isInteger(tagNum)) {
		return { ok: false, error: "tagNum must be a whole number" };
	}
	return { ok: true, value: tagNum };
}

function parseDate(value: unknown): Result<Date, string> {
	if (typeof value !== "object" || value === null || !("day" in value) || !("month" in value) || !("year" in value)) {
		return { ok: false, error: "invalid date" };
	}
	const day: number | undefined = toWholeNumber(value.day);
	const month: number | undefined = toWholeNumber(value.month);
	const year: number | undefined = toWholeNumber(value.year);

	if (day === undefined || month === undefined || year === undefined) {
		return { ok: false, error: "invalid date" };
	}

	try {
		return { ok: true, value: new Date(day, month, year) };
	} catch {
		return { ok: false, error: "invalid date" };
	}
}

function parseItem(body: unknown): Result<Item, string> {
	if (
		typeof body !== "object" ||
		body === null ||
		!("tagNum" in body) ||
		!("description" in body) ||
		!("typeOfItem" in body) ||
		!("location" in body) ||
		!("date" in body) ||
		!("status" in body)
	) {
		return { ok: false, error: "Invalid item" };
	}
	const tagNum: number | undefined = toWholeNumber(body.tagNum);
	const description: unknown = body.description;
	const typeOfItem: ItemType | undefined = toItemType(body.typeOfItem);
	const location: Location | undefined = toLocation(body.location);
	const status: Status | undefined = toStatus(body.status);
	const date: Result<Date, string> = parseDate(body.date);

	if (
		tagNum === undefined ||
		typeof description !== "string" ||
		typeOfItem === undefined ||
		location === undefined ||
		status === undefined
	) {
		return { ok: false, error: "Invalid item" };
	}

	if (!date.ok) {
		return date;
	}

	try {
		return { ok: true, value: new Item(tagNum, description, typeOfItem, location, date.value, status) };
	} catch {
		return { ok: false, error: "Invalid item" };
	}
}

export const routes: Route<AppService>[] = [
	{ method: "GET", pattern: "/health", handler: getHealth },
	{ method: "GET", pattern: "/collection", handler: getCollection },
	{ method: "GET", pattern: "/collection/sorted", handler: getSortedCollection },
	{ method: "GET", pattern: "/summary", handler: getSummary },
	{ method: "POST", pattern: "/items", handler: addItem },
	{ method: "PUT", pattern: "/items/:tagNum", handler: updateItem },
];

/**
 * An example handler: GET /health reports the service name. Replace it with
 * your own handlers. A handler checks the request, calls the model in
 * `service`, and returns a response.
 */
export function getHealth(_request: HttpRequest, service: AppService): HttpResponse {
	return respond(200, { ok: true, service: service.name });
}

// handler for story 1 and 4:
export function getCollection(request: HttpRequest, service: AppService): HttpResponse {
	const locationText: string | undefined = request.query.location;
	const typeText: string | undefined = request.query.type;
	let items: Item[] = service.collection.viewCollection();

	if (locationText !== undefined) {
		const location: Location | undefined = toLocation(locationText);
		if (location === undefined) {
			return fail(400, `unknown location '${locationText}`);
		}
		items = service.collection.filterByLocation(location);
	}
	if (typeText !== undefined) {
		const type: ItemType | undefined = toItemType(typeText);
		if (type === undefined) {
			return fail(400, `item type: ${typeText} unknown`);
		}
		items = items.filter((item: Item) => item.getTypeOfItem() === type);
	}
	return respond(200, items);
}

// story 2:
export async function addItem(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const parsed: Result<Item, string> = parseItem(request.body);
	if (!parsed.ok) {
		return fail(400, parsed.error);
	}
	const added: Result<Item[], string> = service.collection.addItem(parsed.value);
	if (!added.ok) {
		return fail(409, added.error);
	}
	const saved: Result<void, string> = await saveCollection(service.file, service.collection);
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(200, parsed.value);
}

// story 3:
export async function updateItem(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const tagNum: Result<number, string> = tagNumParam(request.params.tagNum);
	if (!tagNum.ok) {
		return fail(400, tagNum.error);
	}

	const body: unknown = request.body;
	if (typeof body !== "object" || body === null || !("status" in body)) {
		return fail(400, "Invalid Body");
	}
	const status: Status | undefined = toStatus(body.status);
	if (status === undefined) {
		return fail(400, "Invalid Status");
	}

	const item: Item | undefined = service.collection.findItem(tagNum.value);
	if (item === undefined) {
		return fail(404, `no item with tagNum '${tagNum.value}'`);
	}

	const updated: Result<Item, string> = item.updateItemStatus(status);
	if (!updated.ok) {
		return fail(409, updated.error);
	}

	const saved: Result<void, string> = await saveCollection(service.file, service.collection);
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(200, item);
}

// story 7
export function getSortedCollection(_request: HttpRequest, service: AppService): HttpResponse {
	return respond(200, service.collection.sortByDate());
}

// story 8
export function getSummary(_request: HttpRequest, service: AppService): HttpResponse {
	return respond(200, service.collection.getSummary());
}
