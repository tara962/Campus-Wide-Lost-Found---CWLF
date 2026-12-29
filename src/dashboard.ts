import type { ItemData } from "./client/api";
import type { ItemApi } from "./client/itemApi";
import { requireElement } from "./dom";
import { dateFromInput, itemText, summaryText } from "./view/items";

/**
 * The lost and found dashboard: the page's forms, buttons and list, and the
 * service they talk to, bundled with the operations that keep the page up to date.
 */
export class Dashboard {
	private readonly message: HTMLElement;
	private readonly summary: HTMLElement;
	private readonly list: HTMLElement;
	private readonly filterLocation: HTMLSelectElement;
	private readonly filterType: HTMLSelectElement;
	private readonly filterButton: HTMLButtonElement;
	private readonly sortButton: HTMLButtonElement;
	private readonly addForm: HTMLFormElement;
	private readonly addTag: HTMLInputElement;
	private readonly addDescription: HTMLInputElement;
	private readonly addType: HTMLSelectElement;
	private readonly addLocation: HTMLSelectElement;
	private readonly addDate: HTMLInputElement;
	private readonly addStatus: HTMLSelectElement;
	private readonly updateForm: HTMLFormElement;
	private readonly updateTag: HTMLInputElement;
	private readonly updateStatus: HTMLSelectElement;
	private readonly api: ItemApi;
	/** Whether the list is shown newest first. Only the two list buttons change it. */
	private sorted: boolean = false;

	/**
	 * Finds every element of the page. Nothing is requested until start is called.
	 *
	 * @param {Document} document the page, which must contain the elements above
	 * @param {ItemApi} api the object to send requests with: an HttpItemApi, or a fake in tests
	 * @throws {Error} "the page has no element matching <selector>" when the
	 *   page is missing one of them
	 */
	public constructor(document: Document, api: ItemApi) {
		this.message = requireElement<HTMLElement>(document, "#message");
		this.summary = requireElement<HTMLElement>(document, "#summary");
		this.list = requireElement<HTMLElement>(document, "#list");
		this.filterLocation = requireElement<HTMLSelectElement>(document, "#filter-location");
		this.filterType = requireElement<HTMLSelectElement>(document, "#filter-type");
		this.filterButton = requireElement<HTMLButtonElement>(document, "#filter-button");
		this.sortButton = requireElement<HTMLButtonElement>(document, "#sort-button");
		this.addForm = requireElement<HTMLFormElement>(document, "#add-form");
		this.addTag = requireElement<HTMLInputElement>(document, "#add-tag");
		this.addDescription = requireElement<HTMLInputElement>(document, "#add-description");
		this.addType = requireElement<HTMLSelectElement>(document, "#add-type");
		this.addLocation = requireElement<HTMLSelectElement>(document, "#add-location");
		this.addDate = requireElement<HTMLInputElement>(document, "#add-date");
		this.addStatus = requireElement<HTMLSelectElement>(document, "#add-status");
		this.updateForm = requireElement<HTMLFormElement>(document, "#update-form");
		this.updateTag = requireElement<HTMLInputElement>(document, "#update-tag");
		this.updateStatus = requireElement<HTMLSelectElement>(document, "#update-status");
		this.api = api;
	}

	/**
	 * Connects the forms and buttons, then shows the items and the summary.
	 *
	 * @returns {Promise<void>} settles once the first list is shown or the error reported
	 */
	public async start(): Promise<void> {
		this.addForm.addEventListener("submit", async (event: Event): Promise<void> => {
			await this.addItem(event);
		});
		this.updateForm.addEventListener("submit", async (event: Event): Promise<void> => {
			await this.changeStatus(event);
		});
		this.filterButton.addEventListener("click", async (): Promise<void> => {
			this.sorted = false;
			await this.showItems();
		});
		this.sortButton.addEventListener("click", async (): Promise<void> => {
			this.sorted = true;
			await this.showItems();
		});
		await this.showItems();
	}

	/**
	 * Shows the items (filtered, or all newest first) and the summary. A service error goes in the
	 * message and leaves the list and the summary as they were.
	 *
	 * @returns {Promise<void>} settles once the page is updated or the error reported
	 */
	public async showItems(): Promise<void> {
		const items = this.sorted
			? await this.api.sortedItems()
			: await this.api.items(this.filterLocation.value, this.filterType.value);
		if (items.ok === false) {
			this.message.textContent = items.error;
			return;
		}
		const summary = await this.api.summary();
		if (summary.ok === false) {
			this.message.textContent = summary.error;
			return;
		}
		this.message.textContent = "";
		this.summary.textContent = summaryText(summary.value);
		showList(this.list, items.value);
	}

	/**
	 * Adds the item typed into the add form, then shows the list. A service error goes in the
	 * message and keeps what was typed.
	 *
	 * @param {Event} event the form's submit event
	 * @returns {Promise<void>} settles once the item is added or the error reported
	 */
	private async addItem(event: Event): Promise<void> {
		event.preventDefault();
		const date = dateFromInput(this.addDate.value);
		if (date === undefined) {
			this.message.textContent = "Please choose a date";
			return;
		}
		const item: ItemData = {
			tagNum: Number(this.addTag.value),
			description: this.addDescription.value,
			typeOfItem: this.addType.value,
			location: this.addLocation.value,
			date: date,
			status: this.addStatus.value,
		};
		const added = await this.api.add(item);
		if (added.ok === false) {
			this.message.textContent = added.error;
			return;
		}
		this.addForm.reset();
		await this.showItems();
	}

	/**
	 * Changes the status of the item named in the update form, then shows the list. A service
	 * error goes in the message.
	 *
	 * @param {Event} event the form's submit event
	 * @returns {Promise<void>} settles once the status is changed or the error reported
	 */
	private async changeStatus(event: Event): Promise<void> {
		event.preventDefault();
		const changed = await this.api.changeStatus(Number(this.updateTag.value), this.updateStatus.value);
		if (changed.ok === false) {
			this.message.textContent = changed.error;
			return;
		}
		await this.showItems();
	}
}

/**
 * Replaces the list's entries with one per item, labelled by itemText, or with "No items found"
 * when there are none.
 */
export function showList(list: HTMLElement, items: ItemData[]): void {
	list.replaceChildren();
	if (items.length === 0) {
		const empty = list.ownerDocument.createElement("li");
		empty.textContent = "No items found";
		list.appendChild(empty);
	}
	for (const item of items) {
		const entry = list.ownerDocument.createElement("li");
		entry.textContent = itemText(item);
		list.appendChild(entry);
	}
}
