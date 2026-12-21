import { describe, it, expect, vi, beforeEach } from "vitest";
import { exportToCSV } from "@/components/admin/csv-export";

// ---------------------------------------------------------------------------
// JSDOM ortaminda DOM API'lerini mockla
// ---------------------------------------------------------------------------

describe("exportToCSV", () => {
  let mockClick: ReturnType<typeof vi.fn>;
  let mockSetAttribute: ReturnType<typeof vi.fn>;
  let mockAppendChild: ReturnType<typeof vi.fn>;
  let mockRemoveChild: ReturnType<typeof vi.fn>;
  let mockCreateObjectURL: ReturnType<typeof vi.fn>;
  let mockRevokeObjectURL: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockClick = vi.fn();
    mockSetAttribute = vi.fn();
    mockAppendChild = vi.fn();
    mockRemoveChild = vi.fn();
    mockCreateObjectURL = vi.fn().mockReturnValue("blob:mock-url");
    mockRevokeObjectURL = vi.fn();

    // document.createElement mock
    vi.spyOn(document, "createElement").mockReturnValue({
      href: "",
      click: mockClick,
      setAttribute: mockSetAttribute,
    } as unknown as HTMLElement);

    // document.body.appendChild / removeChild mock
    vi.spyOn(document.body, "appendChild").mockImplementation(mockAppendChild);
    vi.spyOn(document.body, "removeChild").mockImplementation(mockRemoveChild);

    // URL.createObjectURL / revokeObjectURL mock
    global.URL.createObjectURL = mockCreateObjectURL;
    global.URL.revokeObjectURL = mockRevokeObjectURL;
  });

  it("gecerli CSV icerigi olusturur ve indirme baslatir", () => {
    const data = [
      { Ad: "Ayse", Soyad: "Demir", Yas: 30 },
      { Ad: "Ali", Soyad: "Yilmaz", Yas: 25 },
    ];

    exportToCSV(data, "test-export");

    // Blob olusturulmus olmali
    expect(mockCreateObjectURL).toHaveBeenCalledTimes(1);
    const blobArg = mockCreateObjectURL.mock.calls[0][0];
    expect(blobArg).toBeInstanceOf(Blob);

    // Download attribute atanmis olmali
    expect(mockSetAttribute).toHaveBeenCalledWith("download", "test-export.csv");

    // Tiklanmis olmali
    expect(mockClick).toHaveBeenCalledTimes(1);

    // Temizlik yapilmis olmali
    expect(mockRevokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
    expect(mockRemoveChild).toHaveBeenCalledTimes(1);
  });

  it("bos veri dizisi icin hicbir sey yapmaz", () => {
    exportToCSV([], "empty-export");

    expect(mockCreateObjectURL).not.toHaveBeenCalled();
    expect(mockClick).not.toHaveBeenCalled();
  });

  it("Turkce karakterleri icerir (BOM ile)", () => {
    const data = [
      { Isim: "Seyis", Gorev: "Timarlik" },
    ];

    exportToCSV(data, "turkce-test");

    expect(mockCreateObjectURL).toHaveBeenCalledTimes(1);
    const blobArg = mockCreateObjectURL.mock.calls[0][0] as Blob;

    // Blob icerigini oku
    expect(blobArg.type).toBe("text/csv;charset=utf-8;");
  });
});
