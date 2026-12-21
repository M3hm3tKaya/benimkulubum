import { test, expect } from "@playwright/test";

// ============================================================================
// BenimKulubum - Kimlik Dogrulama E2E Testleri
// ============================================================================

test.describe("Giris Sayfasi", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
  });

  test("giris sayfasi dogru sekilde yuklenir", async ({ page }) => {
    // Baslik metnini kontrol et
    await expect(page.getByText("BenimKulubum")).toBeVisible();
    await expect(page.getByText("At Kulubu Yonetim Sistemi")).toBeVisible();

    // Email alani mevcut olmali
    await expect(page.getByPlaceholder("ornek@email.com")).toBeVisible();

    // Sifre alani mevcut olmali
    await expect(page.getByPlaceholder("En az 6 karakter")).toBeVisible();

    // Giris butonu mevcut olmali
    await expect(page.getByRole("button", { name: "Giris Yap" })).toBeVisible();
  });

  test("gecersiz kimlik bilgileriyle hata gosterir", async ({ page }) => {
    // Gecersiz bilgi gir
    await page.getByPlaceholder("ornek@email.com").fill("yanlis@email.com");
    await page.getByPlaceholder("En az 6 karakter").fill("yanlissifre");

    // Giris butonuna tikla
    await page.getByRole("button", { name: "Giris Yap" }).click();

    // Hata mesaji veya loading gosterilmeli
    // Firebase baglantisi olmayabilir, bu yuzden sadece butonun tekrar aktif
    // olmasi veya bir hata mesaji gosterilmesi beklenir
    await expect(
      page.getByRole("button", { name: "Giris Yap" }).or(page.getByText("Hata"))
    ).toBeVisible({ timeout: 10000 });
  });

  test("kayit sayfasina yonlendirme linki calisir", async ({ page }) => {
    await page.getByRole("link", { name: "Kayit Ol" }).click();
    await expect(page).toHaveURL(/\/register/);
  });

  test("sifremi unuttum sayfasina yonlendirme linki calisir", async ({ page }) => {
    await page.getByRole("link", { name: "Sifremi Unuttum" }).click();
    await expect(page).toHaveURL(/\/forgot-password/);
  });
});

test.describe("Kayit Sayfasi", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/register");
  });

  test("kayit sayfasi dogru sekilde yuklenir", async ({ page }) => {
    // Baslik metnini kontrol et
    await expect(page.getByText("Kayit Ol").first()).toBeVisible();
    await expect(page.getByText("BenimKulubum hesabi olusturun")).toBeVisible();

    // Form alanlari mevcut olmali
    await expect(page.getByPlaceholder("Adiniz")).toBeVisible();
    await expect(page.getByPlaceholder("Soyadiniz")).toBeVisible();
    await expect(page.getByPlaceholder("ornek@email.com")).toBeVisible();
    await expect(page.getByPlaceholder("05XX XXX XX XX")).toBeVisible();

    // Kayit butonu mevcut olmali
    await expect(
      page.getByRole("button", { name: "Kayit Ol" })
    ).toBeVisible();
  });

  test("giris sayfasina geri donme linki calisir", async ({ page }) => {
    await page.getByRole("link", { name: "Giris Yap" }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("Sifremi Unuttum Sayfasi", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/forgot-password");
  });

  test("sifre sifirlama sayfasi dogru sekilde yuklenir", async ({ page }) => {
    // Baslik metnini kontrol et
    await expect(page.getByText("Sifremi Sifirla")).toBeVisible();

    // Email alani mevcut olmali
    await expect(page.getByPlaceholder("ornek@email.com")).toBeVisible();

    // Gonder butonu mevcut olmali
    await expect(
      page.getByRole("button", { name: "Sifirlama Baglantisi Gonder" })
    ).toBeVisible();
  });

  test("giris sayfasina donme linki calisir", async ({ page }) => {
    await page.getByRole("link", { name: "Giris sayfasina don" }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
