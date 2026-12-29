import type { Result } from "../result";
import {
	addItem,
	type FetchLike,
	getItems,
	getSortedItems,
	getSummary,
	type ItemData,
	type SummaryData,
	updateStatus,
} from "./api";

/**
 * Everything the dashboard asks of the lost and found service. The dashboard depends on this
 * contract, not on HTTP: the page passes it an HttpItemApi, and tests can pass a fake.
 */
export interface ItemApi {
	items(location: string, type: string): Promise<Result<ItemData[], string>>;

	sortedItems(): Promise<Result<ItemData[], string>>;

	add(item: ItemData): Promise<Result<ItemData, string>>;

	changeStatus(tagNum: number, status: string): Promise<Result<ItemData, string>>;

	summary(): Promise<Result<SummaryData, string>>;
}

/**
 * An ItemApi that talks to the real service over HTTP. Each method passes its work to the
 * matching function in ./api, with the fetch function it was given.
 */
export class HttpItemApi implements ItemApi {
	private readonly fetchLike: FetchLike;

	public constructor(fetchLike: FetchLike) {
		this.fetchLike = fetchLike;
	}

	public items(location: string, type: string): Promise<Result<ItemData[], string>> {
		return getItems(this.fetchLike, location, type);
	}

	public sortedItems(): Promise<Result<ItemData[], string>> {
		return getSortedItems(this.fetchLike);
	}

	public add(item: ItemData): Promise<Result<ItemData, string>> {
		return addItem(this.fetchLike, item);
	}

	public changeStatus(tagNum: number, status: string): Promise<Result<ItemData, string>> {
		return updateStatus(this.fetchLike, tagNum, status);
	}

	public summary(): Promise<Result<SummaryData, string>> {
		return getSummary(this.fetchLike);
	}
}
