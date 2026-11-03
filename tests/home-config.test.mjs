import test from "node:test";
import assert from "node:assert/strict";
import {
  adminHomeSectionsOrder,
  defaultHomeSections,
  defaultNavigation,
  describeNavTarget,
  mergeHomeSections,
  navRouteAllowlist,
  orderHomeSections,
  toPublicNavigation,
  validateHomeSectionInput,
  validateNavigationList
} from "../src/features/home/config.ts";

test("mergeHomeSections falls back to the seeded defaults and drops unknown keys", () => {
  const merged = mergeHomeSections(null);
  assert.deepEqual(merged.map((section) => section.key), defaultHomeSections.map((section) => section.key));

  const withUnknown = mergeHomeSections([
    ...defaultHomeSections,
    { key: "blog", sortOrder: 12, isEnabled: true },
    { key: "about", sortOrder: 4, isEnabled: false }
  ]);
  assert.equal(withUnknown.find((section) => section.key === "blog"), undefined);
  assert.equal(withUnknown.find((section) => section.key === "about").sortOrder, 4);
  assert.equal(withUnknown.find((section) => section.key === "about").isEnabled, false);
});

test("orderHomeSections pins hero first and contact last regardless of sort_order", () => {
  const scrambled = defaultHomeSections.map((section) => {
    if (section.key === "hero") return { ...section, sortOrder: 90 };
    if (section.key === "contact") return { ...section, sortOrder: 0 };
    if (section.key === "faq") return { ...section, sortOrder: 1 };
    return section;
  });
  const ordered = orderHomeSections(scrambled);
  assert.equal(ordered[0].key, "hero");
  assert.equal(ordered[ordered.length - 1].key, "contact");
  // faq (sort_order 1) ties with about (default 1); the section key is the tie-breaker.
  assert.equal(ordered.findIndex((section) => section.key === "faq"), 2);
  assert.equal(ordered.findIndex((section) => section.key === "about"), 1);
});

test("orderHomeSections hides disabled sections but never the pinned ones", () => {
  const toggled = defaultHomeSections.map((section) => {
    if (section.key === "services") return { ...section, isEnabled: false };
    if (section.key === "hero") return { ...section, isEnabled: false };
    return section;
  });
  const ordered = orderHomeSections(toggled);
  assert.equal(ordered.some((section) => section.key === "services"), false);
  assert.equal(ordered.some((section) => section.key === "hero"), true);
  assert.equal(ordered.some((section) => section.key === "contact"), true);
});

test("adminHomeSectionsOrder keeps disabled sections visible for the admin editor", () => {
  const toggled = defaultHomeSections.map((section) => {
    if (section.key === "services") return { ...section, isEnabled: false };
    if (section.key === "hero") return { ...section, isEnabled: false };
    return section;
  });
  const display = adminHomeSectionsOrder(toggled);
  assert.equal(display.length, defaultHomeSections.length);
  assert.equal(display[0].key, "hero");
  assert.equal(display[display.length - 1].key, "contact");
  assert.equal(display.find((section) => section.key === "services").isEnabled, false);
});

test("section input validation rejects unknown keys, negative order and disabling pinned sections", () => {
  assert.ok(validateHomeSectionInput({ key: "blog", sortOrder: 0, isEnabled: true }).fields?.key);
  assert.ok(validateHomeSectionInput({ key: "faq", sortOrder: -1, isEnabled: true }).fields?.sortOrder);
  assert.ok(validateHomeSectionInput({ key: "faq", sortOrder: 1, isEnabled: "yes" }).fields?.isEnabled);
  assert.ok(validateHomeSectionInput({ key: "hero", sortOrder: 0, isEnabled: false }).fields?.isEnabled);
  assert.ok(validateHomeSectionInput({ key: "contact", sortOrder: 10, isEnabled: false }).fields?.isEnabled);
  const valid = validateHomeSectionInput({ key: "faq", sortOrder: 3, isEnabled: false });
  assert.equal(valid.fields, null);
  assert.deepEqual(valid.value, { key: "faq", sortOrder: 3, isEnabled: false });
});

test("navigation validation enforces the section and route allowlists", () => {
  const base = { key: "work", label: "Work", targetType: "route", targetValue: "/projects", sortOrder: 0, isEnabled: true };
  assert.equal(validateNavigationList([base]).fields, null);

  assert.ok(validateNavigationList([{ ...base, targetValue: "https://evil.example" }]).fields?.["navigation.0.targetValue"]);
  assert.ok(validateNavigationList([{ ...base, targetType: "section", targetValue: "visual-interlude" }]).fields?.["navigation.0.targetValue"]);
  assert.ok(validateNavigationList([{ ...base, label: "  " }]).fields?.["navigation.0.label"]);
  assert.ok(validateNavigationList([{ ...base, key: "BAD KEY" }]).fields?.["navigation.0.key"]);
  assert.ok(validateNavigationList([{ ...base, sortOrder: 1.5 }]).fields?.["navigation.0.sortOrder"]);
  assert.ok(validateNavigationList([base, { ...base }]).fields?.["navigation.1.key"]);
  assert.ok(validateNavigationList(Array.from({ length: 9 }, (_, index) => ({ ...base, key: `key-${index}` }))).fields?.navigation);

  // A section target pointing at a disabled section is rejected at write time.
  const disabled = new Set(defaultHomeSections.filter((section) => section.isEnabled && section.key !== "faq").map((section) => section.key));
  const result = validateNavigationList([{ ...base, targetType: "section", targetValue: "faq" }], { enabledSections: disabled });
  assert.ok(result.fields?.["navigation.0.targetValue"]);

  const enabled = new Set([...disabled, "faq"]);
  assert.equal(validateNavigationList([{ ...base, targetType: "section", targetValue: "faq" }], { enabledSections: enabled }).fields, null);
});

test("toPublicNavigation drops disabled items and items targeting disabled sections", () => {
  const sections = [
    { key: "hero", sortOrder: 0, isEnabled: true },
    { key: "about", sortOrder: 1, isEnabled: false },
    { key: "contact", sortOrder: 10, isEnabled: true }
  ];
  const items = [
    { key: "home", label: "Home", targetType: "section", targetValue: "hero", sortOrder: 2, isEnabled: true },
    { key: "about", label: "About", targetType: "section", targetValue: "about", sortOrder: 0, isEnabled: true },
    { key: "hidden", label: "Ẩn", targetType: "section", targetValue: "hero", sortOrder: 1, isEnabled: false },
    { key: "work", label: "Work", targetType: "route", targetValue: "/projects", sortOrder: 3, isEnabled: true }
  ];
  const publicItems = toPublicNavigation(items, sections);
  assert.deepEqual(publicItems.map((item) => item.key), ["home", "work"]);
  assert.equal(publicItems[0].href, "#top");
  assert.equal(publicItems[1].href, "/projects");
});

test("defaults keep parity with the menu and Home order that shipped before the config", () => {
  assert.deepEqual(defaultNavigation.map((item) => item.label), ["Home", "About", "Work", "Contact"]);
  assert.deepEqual(defaultNavigation.map((item) => item.targetValue), ["hero", "about", "/projects", "contact"]);
  assert.ok(navRouteAllowlist.includes("/projects"));
  assert.equal(describeNavTarget("route", "/projects"), "Thư viện dự án");
  assert.equal(describeNavTarget("section", "about"), "Câu chuyện — Về tôi");
});
