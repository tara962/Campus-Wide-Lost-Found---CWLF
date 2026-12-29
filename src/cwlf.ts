import { Result } from "./result";

export type ItemType = "Device" | "Clothing" | "Bag/Wallet" | "Other";

export type Location = "Library" | "UBC Nest" | "Gym/Rec" | "Restaurant" | "Residence Hall" | "Other";

export type Status = "Lost" | "Found" | "Claimed";

export type CollectionSummary = {
	total: number;
	lost: number;
	found: number;
	claimed: number;
};

// Date class:
export class Date {
	private day: number;
	private month: number;
	private year: number;

	public constructor(day: number, month: number, year: number) {
		if (day < 1 || day > 31) {
			throw new Error("Day must be between 1 and 31 (inclusive)");
		}
		if (month < 1 || month > 12) {
			throw new Error("Month must be between 1 and 12 (inclusive)");
		}
		if (year < 1) {
			throw new Error("Year must be positive");
		}

		this.day = day;
		this.month = month;
		this.year = year;
	}

	public getDay(): number {
		return this.day;
	}
	public getMonth(): number {
		return this.month;
	}
	public getYear(): number {
		return this.year;
	}
}

export class Item {
	private tagNum: number;
	private description: string;
	private typeOfItem: ItemType;
	private location: Location;
	private date: Date;
	private status: Status;

	/**
	 * INVARIANT:
	 * - tagNum is a number > 0
	 */
	public constructor(
		tagNum: number,
		description: string,
		typeOfItem: ItemType,
		location: Location,
		date: Date,
		status: Status,
	) {
		if (tagNum < 1) {
			throw new Error("Tag Number must be greater than zero");
		}

		this.tagNum = tagNum;
		this.description = description;
		this.typeOfItem = typeOfItem;
		this.location = location;
		this.date = date;
		this.status = status;
	}

	public getTagNum(): number {
		return this.tagNum;
	}

	public getDescription(): string {
		return this.description;
	}

	public getTypeOfItem(): ItemType {
		return this.typeOfItem;
	}

	public getLocation(): Location {
		return this.location;
	}

	public getDate(): Date {
		return this.date;
	}

	public getStatus(): Status {
		return this.status;
	}

	public updateItemStatus(newStatus: Status): Result<Item, string> {
		if (this.status === "Claimed") {
			return { ok: false, error: "Cannot change status of a claimed item" };
		}

		this.status = newStatus;

		return { ok: true, value: this };
	}
}

export class Collection {
	private items: Item[];

	public constructor(items: Item[]) {
		this.items = [];

		for (const item of items) {
			const result = this.addItem(item);
			if (!result.ok) {
				throw new Error("Collection cannot contain duplicate tagNums");
			}
		}
	}

	public viewCollection(): Item[] {
		return [...this.items];
	}

	public addItem(item: Item): Result<Item[], string> {
		const duplicate = this.items.find((i: Item) => i.getTagNum() === item.getTagNum());

		if (duplicate !== undefined) {
			return {
				ok: false,
				error: "Item's tagNum has already been assigned - cannot add to collection",
			};
		}

		this.items.push(item);
		return { ok: true, value: this.viewCollection() };
	}

	public filterByLocation(location: Location): Item[] {
		return this.items.filter((item: Item) => item.getLocation() === location);
	}

	public filterByItemType(type: ItemType): Item[] {
		return this.items.filter((item: Item) => item.getTypeOfItem() === type);
	}

	public findItem(tagNum: number): Item | undefined {
		return this.items.find((i: Item) => i.getTagNum() === tagNum);
	}

	// story 7
	public sortByDate(): Item[] {
		const sortedItems = this.viewCollection();

		sortedItems.sort((item1: Item, item2: Item): number => {
			const date1 = item1.getDate();
			const date2 = item2.getDate();

			const value1 = date1.getYear() * 10000 + date1.getMonth() * 100 + date1.getDay();

			const value2 = date2.getYear() * 10000 + date2.getMonth() * 100 + date2.getDay();

			return value2 - value1;
		});

		return sortedItems;
	}

	// story 8
	public getSummary(): CollectionSummary {
		let lost = 0;
		let found = 0;
		let claimed = 0;

		for (const item of this.items) {
			if (item.getStatus() === "Lost") {
				lost++;
			} else if (item.getStatus() === "Found") {
				found++;
			} else {
				claimed++;
			}
		}

		return {
			total: this.items.length,
			lost: lost,
			found: found,
			claimed: claimed,
		};
	}
}
