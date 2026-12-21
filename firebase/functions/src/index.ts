import * as admin from "firebase-admin";

admin.initializeApp();

export { onAppointmentConfirm } from "./triggers/on-appointment-confirm";
export { onAppointmentCancel } from "./triggers/on-appointment-cancel";
export { onAppointmentValidate } from "./triggers/on-appointment-validate";
export { onObservationUrgent } from "./triggers/on-observation-urgent";
export { onStockLow } from "./triggers/on-stock-low";
export { onPackageLow } from "./triggers/on-package-low";
export { documentExpiryCheck } from "./scheduled/document-expiry";
export { dailyReminders } from "./scheduled/daily-reminders";
export { overduePayments } from "./scheduled/overdue-payments";
export { appointmentReminders } from "./scheduled/appointment-reminders";
export { subscriptionRenewals } from "./scheduled/subscription-renewals";
