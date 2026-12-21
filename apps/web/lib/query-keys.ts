export const queryKeys = {
  users: {
    all: ["users"] as const,
    list: (clubId: string) => ["users", "list", clubId] as const,
    detail: (userId: string) => ["users", "detail", userId] as const,
  },
  horses: {
    all: ["horses"] as const,
    list: (clubId: string) => ["horses", "list", clubId] as const,
    detail: (horseId: string) => ["horses", "detail", horseId] as const,
    health: (horseId: string) => ["horses", "health", horseId] as const,
    feeding: (horseId: string) => ["horses", "feeding", horseId] as const,
    documents: (horseId: string) => ["horses", "documents", horseId] as const,
  },
  arenas: {
    all: ["arenas"] as const,
    list: (clubId: string) => ["arenas", "list", clubId] as const,
  },
  appointments: {
    all: ["appointments"] as const,
    list: (clubId: string) => ["appointments", "list", clubId] as const,
    byArena: (clubId: string, arenaId: string) => ["appointments", "byArena", clubId, arenaId] as const,
    byTrainer: (trainerId: string) => ["appointments", "byTrainer", trainerId] as const,
    byRider: (riderId: string) => ["appointments", "byRider", riderId] as const,
  },
  tasks: {
    all: ["tasks"] as const,
    byAssignee: (assigneeId: string) => ["tasks", "byAssignee", assigneeId] as const,
    byDate: (date: string) => ["tasks", "byDate", date] as const,
  },
  payments: {
    all: ["payments"] as const,
    list: (clubId: string) => ["payments", "list", clubId] as const,
    byUser: (userId: string) => ["payments", "byUser", userId] as const,
  },
  packages: {
    all: ["packages"] as const,
    list: (clubId: string) => ["packages", "list", clubId] as const,
    byUser: (userId: string) => ["packages", "byUser", userId] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    unread: (userId: string) => ["notifications", "unread", userId] as const,
  },
  announcements: {
    all: ["announcements"] as const,
    list: (clubId: string) => ["announcements", "list", clubId] as const,
  },
  stock: {
    all: ["stock"] as const,
    list: (clubId: string) => ["stock", "list", clubId] as const,
    movements: (itemId: string) => ["stock", "movements", itemId] as const,
  },
  equipment: {
    all: ["equipment"] as const,
    list: (clubId: string) => ["equipment", "list", clubId] as const,
    assignments: (clubId: string) => ["equipment", "assignments", clubId] as const,
  },
  competitions: {
    all: ["competitions"] as const,
    list: (clubId: string) => ["competitions", "list", clubId] as const,
    entries: (competitionId: string) => ["competitions", "entries", competitionId] as const,
  },
  memberships: {
    types: (clubId: string) => ["memberships", "types", clubId] as const,
    subs: (clubId: string) => ["memberships", "subs", clubId] as const,
  },
  memberDocuments: {
    all: ["memberDocuments"] as const,
    list: (clubId: string) => ["memberDocuments", "list", clubId] as const,
    byUser: (userId: string) => ["memberDocuments", "byUser", userId] as const,
  },
  horseActivity: {
    all: ["horseActivity"] as const,
    byDate: (clubId: string, date: string) => ["horseActivity", "byDate", clubId, date] as const,
  },
  guestRides: {
    all: ["guestRides"] as const,
    byDate: (clubId: string, date: string) => ["guestRides", "byDate", clubId, date] as const,
  },
  packageTemplates: {
    all: ["packageTemplates"] as const,
    list: (clubId: string) => ["packageTemplates", "list", clubId] as const,
  },
  boarderResources: {
    all: ["boarderResources"] as const,
    list: (clubId: string) => ["boarderResources", "list", clubId] as const,
  },
};
