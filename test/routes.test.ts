import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { Collection } from "../src/cwlf";
import { dispatch } from "../src/server/framework/router";
import { routes } from "../src/server/routes";
import { type AppService, startService } from "../src/server/service";

const lostPhone = {
	tagNum: 1,
	description: "black phone",
	typeOfItem: "Device",
	location: "Library",
	date: { day: 5, month: 3, year: 2026 },
	status: "Lost",
};

const foundJacket = {
	tagNum: 2,
	description: "blue jacket",
	typeOfItem: "Clothing",
	location: "Gym/Rec",
	date: { day: 9, month: 3, year: 2026 },
	status: "Found",
};

// responses carry Item objects; this turns a body into plain JSON for comparing
function plain(body: unknown): unknown {
	return JSON.parse(JSON.stringify(body));
}

let dir: string;
let file: string;
let service: AppService;

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), "cwlf-"));
	file = join(dir, "cwlf.json");
	service = { name: "test", collection: new Collection([]), file: file };
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe("Stories 7 and 8 (extra)", () => {
	test("GET /collection/sorted returns newest first", async () => {
		await dispatch(routes, service, "POST", "/items", lostPhone);
		await dispatch(routes, service, "POST", "/items", foundJacket);
		const response = await dispatch(routes, service, "GET", "/collection/sorted", undefined);
		expect(response.status).to.equal(200);
		expect(plain(response.body)).to.deep.equal([foundJacket, lostPhone]);
	});

	test("GET /summary counts items per status", async () => {
		await dispatch(routes, service, "POST", "/items", lostPhone);
		await dispatch(routes, service, "POST", "/items", foundJacket);
		const response = await dispatch(routes, service, "GET", "/summary", undefined);
		expect(response.status).to.equal(200);
		expect(response.body).to.deep.equal({ total: 2, lost: 1, found: 1, claimed: 0 });
	});
});
