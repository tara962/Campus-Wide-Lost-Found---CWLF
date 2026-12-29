import { _descriptors } from "chart.js/helpers";
import { describe, expect, test } from "vitest";
import { check, lowercase } from "zod";
import { Collection, Date, Item } from "../src/cwlf";
import { Result } from "../src/result";

function makeTestDate(): Date {
	return new Date(15, 4, 2026);
}

function makeTestItem(
	tagNum: number,
	description: string,
	typeOfItem: "Device" | "Clothing" | "Bag/Wallet" | "Other",
	location: "Library" | "UBC Nest" | "Gym/Rec" | "Restaurant" | "Residence Hall" | "Other",
	status: "Lost" | "Found" | "Claimed",
): Item {
	return new Item(tagNum, description, typeOfItem, location, makeTestDate(), status);
}

function makeLostPhone(): Item {
	return makeTestItem(8, "iphone 13", "Device", "Restaurant", "Lost");
}

function makeLostHoodie(): Item {
	return makeTestItem(15, "black hoodie", "Clothing", "Library", "Claimed");
}

function makeLostWallet(): Item {
	return makeTestItem(20, "white wallet", "Bag/Wallet", "Library", "Found");
}

describe("Date", () => {
	test("cannot create date with day < 1", () => {
		expect(() => new Date(0, 5, 2026)).to.throw();
	});

	test("cannot create date with day > 31", () => {
		expect(() => new Date(32, 5, 2026)).to.throw();
	});

	test("can create date with day = 1", () => {
		const date = new Date(1, 5, 2026);
		expect(date.getDay()).to.equal(1);
	});

	test("can create date with day = 31", () => {
		const date = new Date(31, 5, 2026);
		expect(date.getDay()).to.equal(31);
	});

	test("cannot create date with month < 1", () => {
		expect(() => new Date(5, 0, 2026)).to.throw();
	});

	test("cannot create date with month > 12", () => {
		expect(() => new Date(5, 13, 2026)).to.throw();
	});

	test("can create date with month = 1", () => {
		const date = new Date(15, 1, 2026);
		expect(date.getMonth()).to.equal(1);
	});

	test("can create date with month = 6", () => {
		const date = new Date(15, 6, 2026);
		expect(date.getMonth()).to.equal(6);
	});

	test("can create date with month = 12", () => {
		const date = new Date(15, 12, 2026);
		expect(date.getMonth()).to.equal(12);
	});

	test("cannot create date with year < 1", () => {
		expect(() => new Date(5, 5, 0)).to.throw();
	});

	test("can create date with a positive year", () => {
		const date = new Date(15, 12, 2026);
		expect(date.getYear()).to.equal(2026);
	});
});

describe("Item", () => {
	test("cannot create item with tagNum = 0", () => {
		expect(() => new Item(0, "black hoodie", "Clothing", "Library", makeTestDate(), "Found")).to.throw();
	});

	test("can create item with tagNum > 0", () => {
		const item = makeLostHoodie();

		expect(item.getTagNum()).to.equal(15);
		expect(item.getDescription()).to.equal("black hoodie");
		expect(item.getTypeOfItem()).to.equal("Clothing");
		expect(item.getLocation()).to.equal("Library");
		expect(item.getStatus()).to.equal("Claimed");
	});

	test("item stores its date correctly", () => {
		const date = makeTestDate();
		const item = new Item(1, "black hoodie", "Clothing", "Library", date, "Found");

		expect(item.getDate()).to.equal(date);
	});
});

describe("viewCollection", () => {
	test("view items in an empty collection", () => {
		const collection = new Collection([]);

		expect(collection.viewCollection()).to.deep.equal([]);
	});

	test("view items in a non-empty collection", () => {
		const phone = makeLostPhone();
		const hoodie = makeLostHoodie();
		const collection = new Collection([phone, hoodie]);

		expect(collection.viewCollection()).to.deep.equal([phone, hoodie]);
	});
});

describe("addItem", () => {
	test("add item to an empty collection", () => {
		const collection = new Collection([]);
		const phone = makeLostPhone();

		const result = collection.addItem(phone);

		expect(result).to.deep.equal({ ok: true, value: [phone] });
	});

	test("add item to a collection with another item", () => {
		const phone = makeLostPhone();
		const hoodie = makeLostHoodie();
		const collection = new Collection([phone]);

		const result = collection.addItem(hoodie);

		expect(result).to.deep.equal({ ok: true, value: [phone, hoodie] });
	});

	test("cannot add items with the same tagNum", () => {
		const phone = makeLostPhone();
		const duplicatePhone = makeTestItem(8, "white wallet", "Bag/Wallet", "Library", "Found");
		const collection = new Collection([phone]);

		const result = collection.addItem(duplicatePhone);

		expect(result.ok).to.equal(false);
		expect(collection.viewCollection()).to.deep.equal([phone]);
	});
});

describe("updateItemStatus", () => {
	test("cannot update an already claimed item", () => {
		const hoodie = makeLostHoodie();

		const result = hoodie.updateItemStatus("Lost");

		expect(result.ok).to.equal(false);

		expect(hoodie.getStatus()).to.equal("Claimed");
	});

	test("can update an item's status", () => {
		const phone = makeLostPhone();

		const result = phone.updateItemStatus("Found");

		expect(result.ok).to.equal(true);
		expect(phone.getStatus()).to.equal("Found");
	});

	test("can update an item's status to Claimed", () => {
		const phone = makeLostPhone();

		const result = phone.updateItemStatus("Claimed");

		expect(result.ok).to.equal(true);
		expect(phone.getStatus()).to.equal("Claimed");
	});
});

describe("filterByLocation", () => {
	test("filter empty collection by location", () => {
		const collection = new Collection([]);

		expect(collection.filterByLocation("Restaurant")).to.deep.equal([]);
	});

	test("filter collection by location", () => {
		const phone = makeLostPhone();
		const hoodie = makeLostHoodie();
		const wallet = makeLostWallet();
		const collection = new Collection([phone, hoodie, wallet]);

		expect(collection.filterByLocation("Library")).to.deep.equal([hoodie, wallet]);
	});

	test("filter collection by location with no matches", () => {
		const collection = new Collection([makeLostPhone(), makeLostHoodie()]);

		expect(collection.filterByLocation("Other")).to.deep.equal([]);
	});
});

describe("sortByDate", () => {
	test("empty collection", () => {
		const coll = new Collection([]);
		expect(coll.sortByDate()).to.deep.equal([]);
	});

	test("sorted collection", () => {
		const phone = new Item(1, "phone", "Device", "Gym/Rec", new Date(2, 1, 2026), "Lost");
		const wallet = new Item(2, "wallet", "Device", "Gym/Rec", new Date(1, 1, 2026), "Lost");
		const collection = new Collection([phone, wallet]);
		expect(collection.sortByDate()).to.deep.equal([phone, wallet]);
	});

	test("unsorted collection", () => {
		const phone = new Item(1, "phone", "Device", "Gym/Rec", new Date(2, 1, 2026), "Lost");
		const wallet = new Item(2, "wallet", "Device", "Gym/Rec", new Date(1, 1, 2026), "Lost");
		const collection = new Collection([wallet, phone]);
		expect(collection.sortByDate()).to.deep.equal([phone, wallet]);
	});

	test("same date: same order as entered", () => {
		const phone = new Item(1, "phone", "Device", "Gym/Rec", new Date(1, 1, 2026), "Lost");
		const wallet = new Item(2, "wallet", "Device", "Gym/Rec", new Date(1, 1, 2026), "Lost");
		const collection = new Collection([phone, wallet]);
		expect(collection.sortByDate()).to.deep.equal([phone, wallet]);
	});
});
