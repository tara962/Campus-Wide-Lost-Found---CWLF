# UBC Campus-Wide Lost & Found

A full-stack web app for recording and tracking lost-and-found items.

## Features
- Add items and update their status
- Filter by location and type, or sort by newest date
- See lost, found and claimed totals

## Built with
TypeScript, HTML, CSS, REST API, Vitest

## Run it
pnpm install
pnpm start      # http://localhost:3000
pnpm test

### Project Specification

UBC CWLF is a digitalized Campus-Wide UBC Lost and Found system.

It would be used by UBC admin (who can view and add items that have been lost and found - it wouldn't be public information) to help Students, Employees and community members report and locate personal items lost on campus. While this application can be accessed and is used by UBC admin with special access, all UBC visitors can benefit from this system.

Admin would record each item's description, item category (typeOfItem), location it was reported to be lost/found in, date it was lost (or found, or claimed, depending on the object's current status), and the item's status. Having this much information would help with filtering possible matches - for example, if there are 5 lost phones, it would be helpful to know where each phone was found to cross-reference with where each individual last saw their phone.

Note: Each item has a unique number that associates the digital record with the physical item, and this acts as an id for objects.

This application is useful because instead of requiring people to travel between buildings and on a consistent basis, checking whether their items have been found, they can contact any admin with access to this system, who can help them locate their belongings, without the hassle of physically searching through hundreds of lost objects.

## User Stories

### Story 1: View Collection of Lost and Found Items

#### Statement:
> "As a UBC administrator, I want a quick way to view all lost and found items in the system so I can see what items have been recorded, and if a reported item has been added to the system."

#### Success Criteria:
* Given that the system contains a list of lost and found items, I can view the entire list, and all items currently in the system are displayed
* Given that the collection contains no items, when I view the collection, then an empty list is returned.

#### Error Criteria
* If a lost and found item hasn't been added to the system, then that item won't be included in the list of items.


### Story 2: Adding a Newly Lost/Found Item

#### Statement:
> "As a UBC administrator, I want a recently lost or found item to be added to the system so it can be recorded and accessed by other administrators, and its owner can eventually be reunited with their belongings."

#### Success Criteria:
* Given a recently found item, be able to add that item to a list of all other lost and found items, and include all relevant information.
* Given that an item has been added to the list, be able to access the different fields associated with the item

#### Error Criteria
* Given a newly found item, it cannot be added to the system with the same tag number as any other item. If this is attemped, the user will receive an error. 
* Once assigned, tag numbers cannot be changed - they are the identifiers of each item. If the user tried to change a tag number, an error will be returned.


### Story 3: Change an Item's Information

#### Statement:
> "As a UBC administrator, I want to be able to update an item's status so the system reflects whether each item has been reported lost, found, or has been claimed by its owner."

#### Success Criteria:
* Be able to update the status of a given item upon a change in state
* Given an item in the lost and found list with status "Lost", when I update its status to "Found", its new status becomes "Found" until it is changed again.

#### Error Criteria
* Given an item with status "Claimed", attempting to change this status will result in an error

### Story 4: Search / Filter for Matches

#### Statement:
> "As a UBC administrator, I want to be able to filter lost and found items by their type or location so that I can more quickly identify potential matches for someone's lost item."

#### Success Criteria:
* Given the system contains multiple items, when I filter by a item type or location then only items belonging to that corresponding field are returned.
* Given the system contains no items fulfilling the selected filters, when I perform the search, then an empty list is returned.

#### Error Criteria
* It's not possible to filter by a location or item type that is not declared by the Type declarations; this is covered by the system.

### Story 5: Save Collection

#### Statement:
> "As a UBC administrator, I want changes made to the lost and found collection to be saved so that item records are not lost when the application is restarted"

#### Success Criteria:
* Given an administrator adds a new item, when the item is successfully added to the collection, then the updated collection is saved to the save file.
* Given an administrator updates an item's status, when the update is successful, then the updated collection is saved to the save file.

#### Error Criteria
* Given the save file cannot be written to, when the collection is changed and the application attempts to save, then the save fails and an error is reported.

### Story 6: Load collection

#### Statement:
> "As a UBC administrator, I want the lost and found collection to be restored when the application starts so that previously recorded items remain accessible without having to enter them again."

#### Success Criteria:
* Given a valid save file exists, when the application starts, then the saved items are loaded into the collection.
* Given no save file exists, when the application starts for the first time, then an empty collection is created.

#### Error Criteria
* Given the save file contains unreadable data or items with duplicate tag numbers, when the application starts, then the data is rejected and an error is reported.

### Story 7: Sort Items by Date (new to old)

#### Statement:
> "As a UBC administrator, I want to sort the collection of items by date, so that I can quickly find the most recently recorded items."

#### Success Criteria:
* The administrator can sort the collection by date, from newest to oldest.
* Sorting does not modify the items or their saved data.

#### Error Criteria
* If the collection cannot be retrieved, the application displays an error message instead of attempting to sort unavailable items.

### Story 8: View a Summary

#### Statement:
> "As a UBC administrator, I want to see a summary of the items in the collection, so that I can quickly understand how many items are lost, found, or claimed."

#### Success Criteria:
* The application displays the total number of items in the collection.
* The application displays the number of items with each status: Lost, Found, and Claimed.
* The summary updates when the collection changes.

#### Error Criteria
* If the collection cannot be retrieved, the application displays an error message.

## Final Design

Design (main classes & types)
* `Date` holds a day, month and year and rejects (throws error) out-of-range values in its constructor
* `Item` holds a tag number, description, type, location, `Date` and status. Its constructor refuses a tag number below 1. 
* `updateItemStatus(newStatus)` returns a `Result` and refuses to change a `Claimed` item
* `Collection` holds the `Item`s in a private array. The constructor and `addItem(item)` refuse a duplicate tag number
* Dependencies: `Collection` uses `Item`, and `Item` uses `Date`

Backend
* `AppService` is the state every handler receives: the `Collection` and the path of the save file. `startService(file)` builds it by calling `loadCollection(file)`, and `saveCollection(file, collection)` writes it
* `routes.ts` holds the route table and the handlers `getCollection`, `addItem`, `updateItem`, `getSortedCollection` and `getSummary`

Frontend
* `api.ts` has one typed function per endpoint. It builds the relative URL, turns a failure status into a `Result` carrying the server's message, and checks the shape of every success body
* `ItemApi` is an interface with one method per endpoint, and `HttpItemApi` implements it by calling the functions in `api.ts`
* `view/items.ts` has functions that turn client values into text and page text into client values
* `Dashboard` finds the page's elements through `requireElement`, wires the forms and buttons, and calls an `ItemApi`. It shows either the result (using `view/items.ts`) or the error message. `browser.ts` is the only place that builds an `HttpItemApi` with the real `fetch` and a `Dashboard`
