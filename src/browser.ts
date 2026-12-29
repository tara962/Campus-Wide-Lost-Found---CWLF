import { HttpItemApi } from "./client/itemApi";
import { Dashboard } from "./dashboard";

const api = new HttpItemApi((url: string, init?: RequestInit): Promise<Response> => fetch(url, init));
const dashboard = new Dashboard(document, api);

dashboard.start().catch((error: unknown): void => {
	document.body.textContent = "The dashboard could not start: " + String(error);
});
