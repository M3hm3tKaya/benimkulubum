import { test, expect } from "@playwright/test";

// ============================================================================
// BenimKulubum - Navigasyon E2E Testleri
// ============================================================================

test.describe("Kimlik dogrulama yonlendirmesi", () => {
  test("oturum acilmamissa giris sayfasina yonlendirir", async ({ page }) => {
    // Korunmali bir sayfaya gitmeye calis
    await page.goto("/admin");

    // Login sayfasina yonlendirilmis olmali
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });

  test("uye paneline erisimde de yonlendirme yapar", async ({ page }) => {
    await page.goto("/member");

    // Login sayfasina yonlendirilmis olmali
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });
});

test.describe("Giris sayfasi navigasyonu", () => {
  test("login sayfasi dogru yuklenir", async ({ page }) => {
    await page.goto("/login");

    // Sayfa basligini kontrol et
    await expect(page.getByText("BenimKulubum")).toBeVisible();
  });

  test("auth sayfalari arasinda gecis yapar", async ({ page }) => {
    // Login sayfasindan baslat
    await page.goto("/login");

    // Register sayfasina git
    await page.getByRole("link", { name: "Kayit Ol" }).click();
    await expect(page).toHaveURL(/\/register/);

    // Login sayfasina geri don
    await page.getByRole("link", { name: "Giris Yap" }).click();
    await expect(page).toHaveURL(/\/login/);

    // Sifremi unuttum sayfasina git
    await page.getByRole("link", { name: "Sifremi Unuttum" }).click();
    await expect(page).toHaveURL(/\/forgot-password/);

    // Login sayfasina geri don
    await page.getByRole("link", { name: "Giris sayfasina don" }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
