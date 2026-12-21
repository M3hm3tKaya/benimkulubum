// Basic input sanitization for user-provided text
export function sanitizeInput(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .trim();
}

// Sanitize HTML content (strip all tags)
export function stripHtml(input: string): string {
  return input.replace(/<[^>]*>/g, "").trim();
}

// Validate and sanitize email
export function sanitizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

// Sanitize phone number (keep only digits and +)
export function sanitizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}
