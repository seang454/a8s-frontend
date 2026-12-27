import kmDashboardMessages from "../public/locales/km/dashboard.json";
import {
  createDashboardTranslate,
  getDashboardCopy,
} from "@/lib/i18n/dashboardCopy";

describe("dashboard copy", () => {
  it("leaves English text exactly as written", () => {
    const t = createDashboardTranslate("EN");

    expect(t("Create Project")).toBe("Create Project");
    expect(t("Step {0} of {1}", [1, 3])).toBe("Step 1 of 3");
    expect(t(undefined)).toBeUndefined();
  });

  it("translates to Khmer and fills placeholders", () => {
    const t = createDashboardTranslate("KH");

    expect(t("Create Project")).toBe("បង្កើតគម្រោង");
    expect(t("Connect Cluster")).toBe("ភ្ជាប់ Cluster");
    expect(t("Ready")).toBe("រួចរាល់");
    expect(t("Step {0} of {1}", [1, 3])).toBe("ជំហានទី 1 នៃ 3");
  });

  it("recognises messages whose values are already filled in", () => {
    expect(getDashboardCopy("KH", "5m ago")).toBe("5 នាទីមុន");
    expect(getDashboardCopy("KH", "All (4)")).toBe("ទាំងអស់ (4)");
  });

  it("keeps unknown text, such as project names, untouched", () => {
    expect(getDashboardCopy("KH", "storefront-web")).toBe("storefront-web");
  });

  it("only uses placeholders that exist in the English source", () => {
    const placeholders = (text: string): string[] =>
      text.match(/\{\d+\}/g) ?? [];

    for (const section of Object.values(kmDashboardMessages)) {
      for (const [source, message] of Object.entries(section)) {
        const known = placeholders(source);
        expect(placeholders(message).filter((p) => !known.includes(p))).toEqual(
          [],
        );
      }
    }
  });
});
