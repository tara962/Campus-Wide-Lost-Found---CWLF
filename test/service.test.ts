import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { Collection, Date, Item } from "../src/cwlf";
import { loadCollection, saveCollection, startService } from "../src/server/service";

let directory: string;
let file: string;

beforeEach(async () => {
	directory = await mkdtemp("cwlf-test-");
	file = `${directory}/collection.json`;
});

afterEach(async () => {
	await rm(directory, { recursive: true, force: true });
});

const bag = new Item(1, "Black backpack", "Bag/Wallet", "UBC Nest", new Date(23, 11, 2026), "Lost");

describe("Persistence", () => {
	test("starts with an empty collection if the file does not exist", async () => {
		const result = await loadCollection(file);

		expect(result.ok).to.equal(true);

		if (result.ok) {
			expect(result.value.viewCollection()).to.deep.equal([]);
		}
	});

	test("saves a collection to a JSON file", async () => {
		const collection = new Collection([bag]);

		const result = await saveCollection(file, collection);

		expect(result.ok).to.equal(true);
	});

	test("restores a saved collection when a new service starts", async () => {
		const collection = new Collection([bag]);

		const saveResult = await saveCollection(file, collection);
		expect(saveResult.ok).to.equal(true);

		// Simulate starting the server again using the same save file.
		const service = await startService(file);

		const items = service.collection.viewCollection();

		expect(items).to.have.length(1);
		expect(items[0].getTagNum()).to.equal(1);
		expect(items[0].getDescription()).to.equal("Black backpack");
		expect(items[0].getStatus()).to.equal("Lost");
	});

	test("returns an error if the file contains invalid JSON", async () => {
		await writeFile(file, "{ invalid JSON", "utf8");

		const result = await loadCollection(file);

		expect(result.ok).to.equal(false);
	});

	test("returns an error if the saved date violates an invariant", async () => {
		const invalidItem = {
			tagNum: 1,
			description: "Black backpack",
			typeOfItem: "Bag/Wallet",
			location: "UBC Nest",
			date: {
				day: 32,
				month: 11,
				year: 2026,
			},
			status: "Lost",
		};

		await writeFile(file, JSON.stringify([invalidItem]), "utf8");

		const result = await loadCollection(file);

		expect(result.ok).to.equal(false);
	});

	test("returns an error if the saved collection has duplicate tag numbers", async () => {
		const item = {
			tagNum: 1,
			description: "Black backpack",
			typeOfItem: "Bag/Wallet",
			location: "UBC Nest",
			date: {
				day: 23,
				month: 11,
				year: 2026,
			},
			status: "Lost",
		};

		await writeFile(file, JSON.stringify([item, item]), "utf8");

		const result = await loadCollection(file);

		expect(result.ok).to.equal(false);
	});
});
