import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("a sample fortnight goes from photos to a checked dashboard and a spreadsheet", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Use the sample fortnight" }).click();
  await expect(page.getByRole("heading", { name: "10 of 10 pages read" })).toBeVisible();
  await page.getByRole("button", { name: "Check the marks" }).click();
  await expect(page.getByText("2 things need you")).toBeVisible();

  await page.getByRole("button", { name: "Rampur Register, 9–14 Nov 1" }).click();
  await page.getByRole("button", { name: "Anjali V, 11 Nov: present" }).click();
  await expect(page.getByText("1 thing needs you")).toBeVisible();

  await page.getByRole("button", { name: "Khajuri Register, 2–7 Nov 1" }).click();
  await expect(page.getByText("Thu 5 Nov: the total on paper says 11, but the marks add up to 10.")).toBeVisible();
  await page.getByRole("button", { name: "Marks are right" }).click();
  await expect(page.getByRole("status")).toHaveText("All checked");

  await page.getByRole("button", { name: "See the dashboard" }).click();
  await expect(page.getByText("30", { exact: true })).toBeVisible();
  await expect(page.getByText("42", { exact: true })).toBeVisible();
  await expect(page.getByText("14 of 27", { exact: true })).toBeVisible();
  await expect(page.getByText("Basantpur: no register for the week of 9 Nov")).toBeVisible();
  await expect(page.getByText(/left out of every number/)).toHaveCount(0);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download for Excel (.csv)" }).click();
  const lines = (await readFile(await (await download).path(), "utf8")).trim().split("\n");
  expect(lines[0]).toBe("record,centre,date,child,value,checked_by");
  expect(lines).toContain("attendance,Rampur,2026-11-11,Anjali V,P,person");
  expect(lines.filter((line) => line.endsWith(",unread"))).toHaveLength(0);
});
