/**
 * Finds the one element matching a selector.
 *
 * @param {Document} document the page
 * @param {string} selector a CSS selector such as "#message"
 * @returns {T} the element
 * @throws {Error} "the page has no element matching <selector>" when there is none
 */
export function requireElement<T extends Element>(document: Document, selector: string): T {
	const element = document.querySelector(selector);
	if (element === null) {
		throw new Error("the page has no element matching " + selector);
	}
	return element as T;
}
