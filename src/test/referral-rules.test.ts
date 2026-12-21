import { describe, expect, it } from "vitest";
import { buildBookReferralUrl, referralCommission } from "@/lib/referral-rules";

describe("Referral commissions", () => {
  it("pays exactly 10% for hard-copy books", () => {
    expect(referralCommission([{ format: "hard", price: 1000, qty: 1 }])).toBe(100);
  });

  it("pays exactly 25% for digital books", () => {
    expect(referralCommission([{ format: "soft", price: 1000, qty: 1 }])).toBe(250);
  });

  it("applies each format's rate in a mixed multi-book order", () => {
    expect(
      referralCommission([
        { format: "hard", price: 1000, qty: 2 },
        { format: "soft", price: 400, qty: 1 },
      ]),
    ).toBe(300);
  });

  it("pays no commission for free digital books", () => {
    expect(referralCommission([{ format: "soft", price: 0, qty: 1 }])).toBe(0);
  });

  it("builds a book-specific link that opens the buying section", () => {
    expect(
      buildBookReferralUrl("https://learnovabookstore.lovable.app", "rich-dad", "abc1234"),
    ).toBe("https://learnovabookstore.lovable.app/books/rich-dad?ref=ABC1234#buy");
  });
});
