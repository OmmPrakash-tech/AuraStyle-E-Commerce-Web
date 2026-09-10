import { test, expect } from "@playwright/test";

test("registration, login, search, cart persistence, checkout, orders and admin fulfillment", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#profile");
  await page
    .getByRole("button", { name: "New to AuraStyle? Create an account" })
    .click();
  await page.getByLabel("Full name", { exact: true }).fill("Browser Customer");
  await page.getByLabel("Email", { exact: true }).fill("buyer@example.test");
  await page
    .getByLabel("Password", { exact: true })
    .fill("browser-test-password");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your private salon" }),
  ).toBeVisible();
  const messages = await (
    await page.request.get("/api/_test/mail?email=buyer@example.test")
  ).json();
  const verifyUrl = messages[0].body.match(/http[^\s]+/)[0];
  await page.goto(verifyUrl);
  await page.getByRole("button", { name: "Verify email", exact: true }).click();
  await expect(
    page.getByText("Email verified. You can now place orders.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to account" }).click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByLabel("Email", { exact: true }).fill("buyer@example.test");
  await page
    .getByLabel("Password", { exact: true })
    .fill("browser-test-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your private salon" }),
  ).toBeVisible();
  await page.goto("/#shop");
  await page
    .getByPlaceholder("Filter salon (e.g. wool, suit, titanium)...")
    .fill("Black");
  await expect(page.locator('[id^="product-card-"]')).toHaveCount(1);
  await page
    .getByRole("button", { name: "View Black Cotton Shirt", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Black Cotton Shirt", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Black Cotton Shirt", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "View Cart" }).click();
  const bag = page.getByRole("dialog", { name: "Shopping bag" });
  await expect(
    bag.getByText("Black Cotton Shirt", { exact: true }),
  ).toBeVisible();
  await bag.getByRole("button", { name: "Increase quantity" }).click();
  await bag.getByRole("button", { name: "Secure Checkout" }).click();
  await page.getByLabel("Recipient name").fill("Browser Customer");
  await page.getByLabel("Street address").fill("12 Browser Road");
  await page.getByLabel("City", { exact: true }).fill("Bengaluru");
  await page.getByLabel("State", { exact: true }).fill("Karnataka");
  await page.getByLabel("PIN code").fill("560001");
  await page.getByLabel("Mobile number").fill("9876543210");
  await page.getByRole("button", { name: /Place order/ }).click();
  await expect(
    page.getByRole("heading", { name: "Thank you. Your order is placed." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "View order history" }).click();
  await page.getByRole("button", { name: "View order", exact: true }).click();
  await expect(
    page.getByText("Black Cotton Shirt", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Qty 2", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByLabel("Email", { exact: true }).fill("admin@example.test");
  await page
    .getByLabel("Password", { exact: true })
    .fill("browser-test-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("button", { name: "Manage store" }).click();
  await expect(
    page.getByRole("heading", { name: "Atelier Board" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "orders", exact: true }).click();
  await page.getByRole("button", { name: "Mark processing" }).click();
  await page.getByRole("button", { name: "Mark shipped" }).click();
  await page.getByRole("button", { name: "Mark delivered" }).click();
  await expect(page.getByText("delivered", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "products", exact: true }).click();
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  await page.getByLabel("Name", { exact: true }).fill("Browser Linen Jacket");
  await page.getByLabel("Price (INR)").fill("2499");
  await page.getByLabel("Available stock (all variants)").fill("8");
  await page
    .getByLabel("Description", { exact: true })
    .fill("A lightweight linen jacket.");
  await page
    .getByLabel("Images (one HTTPS URL or uploaded path per line)")
    .fill("/uploads/products/shirt.jpg");
  await page.getByRole("button", { name: "Save product" }).click();
  const jacket = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Browser Linen Jacket" }),
  });
  await expect(jacket).toBeVisible();
  await jacket.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Available stock (all variants)").fill("9");
  await page.getByRole("button", { name: "Save product" }).click();
  await expect(jacket.getByText(/Stock 9/)).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await jacket.getByRole("button", { name: "Archive" }).click();
  await expect(jacket.getByText(/Archived/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("responsive navigation, filters, wishlist and optional AI fallback", async ({
  page,
}) => {
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#shop");
    await expect(page.locator('[id^="product-card-"]').first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
  }
  await page.screenshot({
    path: "test-results/catalog-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({
    path: "test-results/catalog-mobile.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Add to wishlist" }).first().click();
  await page.goto("/#wishlist");
  await expect(page.locator('[id^="product-card-"]')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('[id^="product-card-"]')).toHaveCount(1);
  await page.goto("/#shop");
  await page.getByLabel("Maximum price (₹)").fill("500");
  await expect(
    page.getByRole("heading", { name: "No products found" }),
  ).toBeVisible();
  await page.goto("/#stylist");
  await page.getByLabel("Ask your stylist").fill("black shirt under ₹1500");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText(/The AI stylist is unavailable/)).toBeVisible();
  await expect(page.locator('[id^="product-card-"]')).toHaveCount(1);
  await page.goto("/#details/999999");
  await expect(page.getByRole("alert")).toBeVisible();
  await page.goto("/#admin");
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
});

test("forgot password, email link, password confirmation and new login", async ({
  page,
}) => {
  const email = "recovery@example.test";
  await page.request.post("/api/auth/register", {
    data: {
      name: "Recovery Customer",
      email,
      password: "original-password-123",
    },
  });
  await page.goto("/#profile");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page
    .getByRole("button", { name: "Forgot password?", exact: true })
    .click();
  await page.getByLabel("Account email").fill(email);
  await page
    .getByRole("button", { name: "Send reset link", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "If an active account" }),
  ).toBeVisible();
  const messages = await (
    await page.request.get(`/api/_test/mail?email=${email}`)
  ).json();
  const resetUrl = messages
    .find((m: { subject: string }) => m.subject.includes("Reset your password"))
    .body.match(/http[^\s]+/)[0];
  await page.goto(resetUrl);
  await expect(page).toHaveURL(/#reset-password$/);
  await page
    .getByLabel("New password", { exact: true })
    .fill("replacement-password-123");
  await page.getByLabel("Confirm new password").fill("mismatched-password-123");
  await page
    .getByRole("button", { name: "Reset password", exact: true })
    .click();
  await expect(
    page.getByText("Passwords do not match.", { exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("Confirm new password")
    .fill("replacement-password-123");
  await page
    .getByRole("button", { name: "Reset password", exact: true })
    .click();
  await expect(
    page.getByText(
      "Password reset successfully. Sign in with your new password.",
      { exact: true },
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to account" }).click();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page
    .getByLabel("Password", { exact: true })
    .fill("replacement-password-123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your private salon" }),
  ).toBeVisible();
  await expect(page.getByText("Email verified", { exact: true })).toBeVisible();
});
