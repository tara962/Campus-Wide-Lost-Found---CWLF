import { Collection, Date, Item } from "../cwlf";
import type { Result } from "../result";
import { readJsonFile, writeJsonFile } from "./persistence";

/**
 * The state your handlers work on. Every handler receives this state.
 *
 * Currently, just a name. In Phase 2, you can make it contain any model
 * elements you need to share across your system.
 */
export type AppService = {
	name: string;
	collection: Collection;
	file: string;
};

export async function loadCollection(file: string): Promise<Result<Collection, string>> {
	const result = await readJsonFile(file);
	if (!result.ok) {
		return { ok: false, error: result.error };
	}

	// A missing file means the collection starts empty.
	if (result.value === undefined) {
		return { ok: true, value: new Collection([]) };
	}

	if (!Array.isArray(result.value)) {
		return { ok: false, error: "Invalid collection file" };
	}

	const items: Item[] = [];
	for (const entry of result.value) {
		// if (!isRecord(entry) || !isRecord(entry.date)) {
		//     return { ok: false, error: "Invalid item in collection file" };
		// }
		const date = entry.date;

		try {
			const itemDate = new Date(date.day, date.month, date.year);

			const item = new Item(entry.tagNum, entry.description, entry.typeOfItem, entry.location, itemDate, entry.status);
			items.push(item);
		} catch {
			return {
				ok: false,
				error: "Could not restore item",
			};
		}
	}

	try {
		return { ok: true, value: new Collection(items) };
	} catch {
		return {
			ok: false,
			error: "Could not restore collection",
		};
	}
}

export async function saveCollection(file: string, collection: Collection): Promise<Result<void, string>> {
	const items = collection.viewCollection().map((item) => ({
		tagNum: item.getTagNum(),
		description: item.getDescription(),
		typeOfItem: item.getTypeOfItem(),
		location: item.getLocation(),
		date: {
			day: item.getDate().getDay(),
			month: item.getDate().getMonth(),
			year: item.getDate().getYear(),
		},
		status: item.getStatus(),
	}));

	return await writeJsonFile(file, items);
}

/**
 * Builds the service the server runs with. `start.ts` calls it
 * when the server is started. In Phase 2, load saved state from
 * disk here. Tests build their own AppService to control their state.
 *
 * @returns the service handlers will be given
 */
export async function startService(file: string = "data/cwlf.json"): Promise<AppService> {
	const result = await loadCollection(file);

	if (!result.ok) {
		throw new Error(result.error);
	}

	return { name: "210-project", collection: result.value, file: file };
}
