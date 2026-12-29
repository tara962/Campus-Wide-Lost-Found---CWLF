# UBC CWLF API

An `Item` is:

`{ tagNum: number, description: string, typeOfItem: string, location: string, date: { day: number, month: number, year: number }, status: string }`

* `typeOfItem` is one of `"Device"`, `"Clothing"`, `"Bag/Wallet"`, `"Other"`.
* `location` is one of `"Library"`, `"UBC Nest"`, `"Gym/Rec"`, `"Restaurant"`, `"Residence Hall"`, `"Other"`.
* `status` is one of `"Lost"`, `"Found"`, `"Claimed"`.
* `tagNum` is a whole number of at least 1, unique across the collection.
* `date.day` is 1 to 31, `date.month` is 1 to 12, `date.year` is at least 1 (all whole numbers).

### GET /collection

Returns every item in the collection, optionally filtered by location and/or item type. When both filters are given, only items matching both are returned.

* Parameters: `location` one of the location values above; `type` (query, optional), one of the item type values above.
* Success: `200` with `Item[]`, in the order the items were added. The list is empty when there are no items or none match.
* Errors:
    * `400` `{ error: "unknown location '<location>'" }` when `location` is given but is not a valid location. 
    * `400` `{ error: "unknown item type '<type>'" }` when `type` is given but is not a valid item type.

### GET /collection/sorted

Returns every item, sorted by date from newest to oldest. The stored collection is not changed.
* Parameters: none.
* Success: `200` with `Item[]`, newest date first. The list is empty when there are no items.
* Errors: none.

### GET /summary

Returns how many items are in the collection, in total and for each status.

* Parameters: none.
* Success: `200` with `{ total: number, lost: number, found: number, claimed: number }`.
* Errors: none.

### POST /items

Adds a new item to the collection and saves the collection to disk.

* Parameters: none.
* Body: an `Item`, with all six fields required: `{ tagNum: number, description: string, typeOfItem: string, location: string, date: { day: number, month: number, year: number }, status: string }`.
* Success: `200` with the added `Item`.
* Errors:
    * `400` `{ error: "body must be { tagNum: number, description: string, typeOfItem: string, location: string, date: { day, month, year }, status: string }" }` when the body is not an object, a field is missing or of the wrong type, `tagNum` is not a whole number, or `typeOfItem`, `location` or `status` is not one of the allowed values.
    * `400` `{ error: "date must be { day: number, month: number, year: number }" }` when `date` is not an object with whole-number `day`, `month` and `year`.
    * `400` `{ error: "Error: Tag Number must be greater than zero" }` when `tagNum` is less than 1.
    * `400` `{ error: "Error: Day must be between 1 and 31 (inclusive)" }`, `{ error: "Error: Month must be between 1 and 12 (inclusive)" }` or `{ error: "Error: Year must be positive" }` when the corresponding date field is out of range.
    * `409` `{ error: "Item's tagNum has already been assigned - cannot add to collection" }` when an item with that `tagNum` already exists. The collection is unchanged.
    * `500` `{ error: "could not write <file>: <reason>" }` when the collection cannot be saved to disk.

### PUT /items/:tagNum

Changes the status of one item and saves the collection to disk. The `tagNum` of an item cannot be changed.

* Parameters: `tagNum` (path), the item's tag number, a whole number.
* Body: `{ status: string }`, where `status` is a valid status
* Success: `200` with the updated `Item`.
* Errors:
    * `400` `{ error: "tagNum must be a whole number" }` when `tagNum` is not a whole number.
    * `400` `{ error: "Invalid body" }` when the body is not an object or `status` is missing or not one of the allowed values.
    * `404` `{ error: "no item with tagNum '<tagNum>'" }` when no item has that tag number.
    * `409` `{ error: "Cannot change status of a claimed item" }` when the item's current status is `"Claimed"`. The item is unchanged.
    * `500` `{ error: "could not write <file>: <reason>" }` when the collection cannot be saved to disk.