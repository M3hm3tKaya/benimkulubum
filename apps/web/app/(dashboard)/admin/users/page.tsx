"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { type ColumnDef } from "@tanstack/react-table";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Users,
  Plus,
  Pencil,
  Trash2,
  MoreHorizontal,
  AlertCircle,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { DataTable } from "@/components/shared/data-table";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { useToast } from "@/components/ui/use-toast";
import {
  USER_ROLE_LABELS,
  RIDER_LEVEL_LABELS,
  AGE_GROUP_LABELS,
  PERMISSION_MODULE_LABELS,
  PERMISSION_MODULES,
  hasModulePermission,
  getAgeGroup,
  isMinor,
} from "@benimkulubum/shared";
import type { UserRole, RiderLevel, PermissionModule } from "@benimkulubum/shared";
import { useClubUsers } from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";
import { toSafeDate } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import { MemberDocumentsDialog } from "@/components/admin/member-documents-dialog";
import { db } from "@benimkulubum/firebase/config";
import { collection, doc, addDoc, updateDoc, deleteDoc } from "firebase/firestore";

// ---- Form Schema ----

const userFormSchema = z
  .object({
    firstName: z.string().min(2, "Ad en az 2 karakter olmalıdır"),
    lastName: z.string().min(2, "Soyad en az 2 karakter olmalıdır"),
    email: z.string().email("Geçerli bir e-posta adresi giriniz"),
    phone: z.string().optional(),
    role: z.enum(["ADMIN", "TRAINER", "GROOM", "MEMBER"]),
    riderLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
    dateOfBirth: z.string().optional(),
    guardianName: z.string().optional(),
    guardianPhone: z.string().optional(),
    guardianRelation: z.string().optional(),
    attendanceNote: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role !== "MEMBER" || !data.dateOfBirth) return;
    const dob = new Date(`${data.dateOfBirth}T00:00:00`);
    if (!isMinor(dob)) return;
    if (!data.guardianName?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["guardianName"],
        message: "18 yas alti uye icin muhatap adi zorunludur",
      });
    }
    if (!data.guardianPhone?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["guardianPhone"],
        message: "18 yas alti uye icin muhatap telefonu zorunludur",
      });
    }
  });

type UserFormData = z.infer<typeof userFormSchema>;

// ---- Types ----

interface UserRow {
  id: string;
  firstName: string;
  lastName: string;
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  riderLevel?: RiderLevel;
  isActive: boolean;
  dateOfBirth?: Date;
  guardian?: { name: string; phone: string; relation: string };
  attendanceNote?: string;
  permissions?: Partial<Record<PermissionModule, boolean>>;
}

// ---- Helper: Map Firestore document to UserRow ----

function mapFirestoreToUserRow(doc: Record<string, unknown>): UserRow {
  const firstName = (doc.firstName as string) || "";
  const lastName = (doc.lastName as string) || "";
  const displayName =
    (doc.displayName as string) ||
    (firstName && lastName ? `${firstName} ${lastName}` : firstName || lastName || "");

  const guardianRaw = doc.guardian as
    | { name?: string; phone?: string; relation?: string }
    | undefined;

  return {
    id: doc.id as string,
    firstName,
    lastName,
    displayName,
    email: (doc.email as string) || "",
    phone: (doc.phone as string) || "",
    role: (doc.role as UserRole) || "MEMBER",
    riderLevel: (doc.riderLevel as RiderLevel) || undefined,
    isActive: doc.isActive !== false,
    dateOfBirth: doc.dateOfBirth ? toSafeDate(doc.dateOfBirth) : undefined,
    guardian: guardianRaw
      ? {
          name: guardianRaw.name || "",
          phone: guardianRaw.phone || "",
          relation: guardianRaw.relation || "",
        }
      : undefined,
    attendanceNote: (doc.attendanceNote as string) || undefined,
    permissions:
      (doc.permissions as Partial<Record<PermissionModule, boolean>>) ||
      undefined,
  };
}

// ---- Helper: Date -> "YYYY-MM-DD" ----

function formatDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// ---- Helper: permissions -> toggle state ----

function buildPermissionState(
  permissions?: Partial<Record<PermissionModule, boolean>>
): Record<PermissionModule, boolean> {
  const state = {} as Record<PermissionModule, boolean>;
  for (const moduleKey of PERMISSION_MODULES) {
    state[moduleKey] = hasModulePermission(permissions, moduleKey);
  }
  return state;
}

// ---- Role Badge Color Map ----

const roleBadgeColors: Record<UserRole, string> = {
  ADMIN: "bg-purple-100 text-purple-800 border-purple-200",
  TRAINER: "bg-blue-100 text-blue-800 border-blue-200",
  GROOM: "bg-amber-100 text-amber-800 border-amber-200",
  MEMBER: "bg-green-100 text-green-800 border-green-200",
};

export default function AdminUsersPage() {
  const { toast } = useToast();
  const { clubId } = useAuth();
  const { data: firestoreUsers, loading } = useClubUsers();

  // Map Firestore data to UserRow format
  const users = useMemo(() => {
    return firestoreUsers.map(mapFirestoreToUserRow);
  }, [firestoreUsers]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserRow | null>(null);
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [documentsDialogOpen, setDocumentsDialogOpen] = useState(false);
  const [documentsUser, setDocumentsUser] = useState<UserRow | null>(null);
  const [modulePermissions, setModulePermissions] = useState<
    Record<PermissionModule, boolean>
  >(() => buildPermissionState());

  const form = useForm<UserFormData>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      role: "MEMBER",
      riderLevel: undefined,
      dateOfBirth: "",
      guardianName: "",
      guardianPhone: "",
      guardianRelation: "",
      attendanceNote: "",
    },
  });

  const watchedRole = form.watch("role");
  const watchedDateOfBirth = form.watch("dateOfBirth");

  // Live age group badge + minor check from the date input
  const watchedDob = watchedDateOfBirth
    ? new Date(`${watchedDateOfBirth}T00:00:00`)
    : null;
  const liveAgeGroup = getAgeGroup(watchedDob);
  const dobIsMinor = isMinor(watchedDob);

  // Filter users by role
  const filteredUsers = useMemo(() => {
    if (roleFilter === "ALL") return users;
    return users.filter((u) => u.role === roleFilter);
  }, [users, roleFilter]);

  // Open create dialog
  const handleCreate = () => {
    setEditingUser(null);
    form.reset({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      role: "MEMBER",
      riderLevel: undefined,
      dateOfBirth: "",
      guardianName: "",
      guardianPhone: "",
      guardianRelation: "",
      attendanceNote: "",
    });
    setModulePermissions(buildPermissionState());
    setDialogOpen(true);
  };

  // Open edit dialog
  const handleEdit = (user: UserRow) => {
    setEditingUser(user);
    form.reset({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      riderLevel: user.riderLevel,
      dateOfBirth: user.dateOfBirth ? formatDateInput(user.dateOfBirth) : "",
      guardianName: user.guardian?.name ?? "",
      guardianPhone: user.guardian?.phone ?? "",
      guardianRelation: user.guardian?.relation ?? "",
      attendanceNote: user.attendanceNote ?? "",
    });
    setModulePermissions(buildPermissionState(user.permissions));
    setDialogOpen(true);
  };

  // Open member documents dialog
  const handleDocumentsClick = (user: UserRow) => {
    setDocumentsUser(user);
    setDocumentsDialogOpen(true);
  };

  // Open delete confirmation
  const handleDeleteClick = (user: UserRow) => {
    setDeletingUser(user);
    setDeleteDialogOpen(true);
  };

  // Confirm delete
  const handleDeleteConfirm = async () => {
    if (!deletingUser) return;
    try {
      const userRef = doc(db, "users", deletingUser.id);
      await deleteDoc(userRef);
      toast({
        title: "Kullanıcı silindi",
        description: `${deletingUser.displayName} başarıyla silindi.`,
      });
      setDeleteDialogOpen(false);
      setDeletingUser(null);
    } catch (error) {
      console.error("Kullanıcı silme hatası:", error);
      toast({
        title: "Hata",
        description: "Silme işlemi sırasında bir hata oluştu.",
        variant: "destructive",
      });
    }
  };

  // Submit form (create or edit)
  const onSubmit = async (data: UserFormData) => {
    try {
      const {
        dateOfBirth,
        guardianName,
        guardianPhone,
        guardianRelation,
        attendanceNote,
        riderLevel,
        ...base
      } = data;

      const payload: Record<string, unknown> = {
        ...base,
        ...(riderLevel ? { riderLevel } : {}),
      };

      if (data.role === "MEMBER") {
        if (dateOfBirth) {
          payload.dateOfBirth = new Date(`${dateOfBirth}T00:00:00`);
        }
        const hasGuardian = [guardianName, guardianPhone, guardianRelation].some(
          (v) => v && v.trim()
        );
        if (hasGuardian) {
          payload.guardian = {
            name: guardianName?.trim() ?? "",
            phone: guardianPhone?.trim() ?? "",
            relation: guardianRelation?.trim() ?? "",
          };
        }
        if (attendanceNote?.trim()) {
          payload.attendanceNote = attendanceNote.trim();
        }
      }

      // Permissions: only persist disabled modules; if all enabled, reset
      // an existing map with {} instead of writing anything on create
      const disabledModules = PERMISSION_MODULES.filter(
        (moduleKey) => modulePermissions[moduleKey] === false
      );
      if (disabledModules.length > 0) {
        payload.permissions = Object.fromEntries(
          disabledModules.map((moduleKey) => [moduleKey, false])
        );
      } else if (
        editingUser?.permissions &&
        Object.values(editingUser.permissions).some((v) => v === false)
      ) {
        payload.permissions = {};
      }

      if (editingUser) {
        const userRef = doc(db, "users", editingUser.id);
        await updateDoc(userRef, { ...payload, updatedAt: new Date() });
        toast({
          title: "Kullanıcı güncellendi",
          description: `${data.firstName} ${data.lastName} başarıyla güncellendi.`,
        });
      } else {
        const usersCol = collection(db, "users");
        await addDoc(usersCol, { ...payload, clubId, isActive: true, createdAt: new Date() });
        toast({
          title: "Kullanıcı oluşturuldu",
          description: `${data.firstName} ${data.lastName} başarıyla eklendi.`,
        });
      }
      setDialogOpen(false);
      form.reset();
    } catch (error) {
      console.error("Kullanıcı kaydetme hatası:", error);
      toast({
        title: "Hata",
        description: "İşlem sırasında bir hata oluştu.",
        variant: "destructive",
      });
    }
  };

  // Table columns
  const columns: ColumnDef<UserRow>[] = [
    {
      accessorKey: "displayName",
      header: "Ad Soyad",
      cell: ({ row }) => {
        const user = row.original;
        const ageGroup =
          user.role === "MEMBER" ? getAgeGroup(user.dateOfBirth ?? null) : null;
        return (
          <div>
            <div className="font-medium">{user.displayName}</div>
            {user.role === "MEMBER" && (
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                {ageGroup ? (
                  <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-800">
                    {AGE_GROUP_LABELS[ageGroup]}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">-</span>
                )}
                {user.guardian?.name && (
                  <span className="text-xs text-muted-foreground">
                    Muhatap: {user.guardian.name}
                  </span>
                )}
              </div>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.original.email}</span>
      ),
    },
    {
      accessorKey: "role",
      header: "Rol",
      cell: ({ row }) => {
        const role = row.original.role;
        return (
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${roleBadgeColors[role]}`}
          >
            {USER_ROLE_LABELS[role]}
          </span>
        );
      },
    },
    {
      accessorKey: "isActive",
      header: "Durum",
      cell: ({ row }) => (
        <StatusBadge status={row.original.isActive ? "ACTIVE" : "SUSPENDED"} />
      ),
    },
    {
      id: "actions",
      header: "İşlemler",
      cell: ({ row }) => {
        const user = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleEdit(user)}>
                <Pencil className="mr-2 h-4 w-4" />
                Düzenle
              </DropdownMenuItem>
              {user.role === "MEMBER" && (
                <DropdownMenuItem onClick={() => handleDocumentsClick(user)}>
                  <FileText className="mr-2 h-4 w-4" />
                  Belgeler
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onClick={() => handleDeleteClick(user)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Sil
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton variant="table" count={6} />
      </div>
    );
  }

  if (users.length === 0 && roleFilter === "ALL") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 space-y-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Users className="h-6 w-6" />
              Kullanıcı Yönetimi
            </h1>
            <p className="text-muted-foreground mt-1">
              Kulüp üyelerini yönetin ve rolleri atayın
            </p>
          </div>
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Yeni Kullanıcı
            </Button>
          </motion.div>
        </div>

        <EmptyState
          icon={Users}
          title="Henüz Kullanıcı Eklenmemiş"
          description="Kulübünüze ait kullanıcılar burada görüntülenecektir. Yeni bir kullanıcı ekleyerek başlayabilirsiniz."
          action={{
            label: "Yeni Kullanıcı Ekle",
            onClick: handleCreate,
          }}
        />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-6"
    >
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="h-6 w-6" />
            Kullanıcı Yönetimi
          </h1>
          <p className="text-muted-foreground mt-1">
            Kulüp üyelerini yönetin ve rolleri atayın
          </p>
        </div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Yeni Kullanıcı
          </Button>
        </motion.div>
      </div>

      {/* Data Table */}
      {filteredUsers.length === 0 && roleFilter !== "ALL" ? (
        <EmptyState
          icon={Users}
          title="Kullanıcı Bulunamadı"
          description="Bu role sahip kullanıcı bulunmamaktadır."
          action={{
            label: "Filtreyi Temizle",
            onClick: () => setRoleFilter("ALL"),
          }}
        />
      ) : (
        <DataTable
          columns={columns}
          data={filteredUsers}
          searchKey="displayName"
          searchPlaceholder="Ad veya soyad ara..."
          filterComponent={
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Rol Filtrele" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tümü</SelectItem>
                <SelectItem value="ADMIN">Yönetici</SelectItem>
                <SelectItem value="TRAINER">Antrenör</SelectItem>
                <SelectItem value="GROOM">Seyis</SelectItem>
                <SelectItem value="MEMBER">Üye</SelectItem>
              </SelectContent>
            </Select>
          }
        />
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[500px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingUser ? "Kullanıcı Düzenle" : "Yeni Kullanıcı"}
            </DialogTitle>
            <DialogDescription>
              {editingUser
                ? "Kullanıcı bilgilerini güncelleyin."
                : "Yeni bir kullanıcı eklemek için formu doldurun."}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ad</FormLabel>
                      <FormControl>
                        <Input placeholder="Ad" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Soyad</FormLabel>
                      <FormControl>
                        <Input placeholder="Soyad" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="ornek@email.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Telefon</FormLabel>
                    <FormControl>
                      <Input placeholder="05XX XXX XX XX" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rol</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Rol seçiniz" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((role) => (
                          <SelectItem key={role} value={role}>
                            {USER_ROLE_LABELS[role]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <AnimatePresence>
                {watchedRole === "MEMBER" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <FormField
                      control={form.control}
                      name="riderLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Binici Seviyesi</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            value={field.value ?? ""}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Seviye seçiniz" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {(Object.keys(RIDER_LEVEL_LABELS) as RiderLevel[]).map(
                                (level) => (
                                  <SelectItem key={level} value={level}>
                                    {RIDER_LEVEL_LABELS[level]}
                                  </SelectItem>
                                )
                              )}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="dateOfBirth"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Dogum Tarihi</FormLabel>
                          <div className="flex items-center gap-2">
                            <FormControl>
                              <Input type="date" {...field} />
                            </FormControl>
                            {liveAgeGroup && (
                              <span className="inline-flex shrink-0 items-center rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                                {AGE_GROUP_LABELS[liveAgeGroup]}
                              </span>
                            )}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="space-y-3 rounded-md border p-3">
                      <p className="text-sm font-medium">Muhatap Bilgileri</p>
                      {dobIsMinor && (
                        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>
                            18 yas alti uye icin muhatap (veli) bilgisi ve
                            muvafakatname zorunludur
                          </span>
                        </div>
                      )}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <FormField
                          control={form.control}
                          name="guardianName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Ad Soyad</FormLabel>
                              <FormControl>
                                <Input placeholder="Ad Soyad" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="guardianPhone"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Telefon</FormLabel>
                              <FormControl>
                                <Input placeholder="05XX XXX XX XX" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="guardianRelation"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Yakinlik</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="orn. Anne, Baba, Kendisi"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    <FormField
                      control={form.control}
                      name="attendanceNote"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Derse Gelis Notu</FormLabel>
                          <FormControl>
                            <Textarea
                              rows={2}
                              placeholder="Derse kimle geliyor, nasil geliyor... (orn. Annesi birakiyor, servisle geliyor)"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Yetkiler (modul bazli erisim) */}
              <div className="space-y-2 rounded-md border p-3">
                <Label>Yetkiler</Label>
                <p className="text-xs text-muted-foreground">
                  Kapali modullere bu kullanici erisemez
                </p>
                <div className="flex flex-wrap gap-2">
                  {PERMISSION_MODULES.map((moduleKey) => {
                    const enabled = modulePermissions[moduleKey];
                    return (
                      <button
                        key={moduleKey}
                        type="button"
                        onClick={() =>
                          setModulePermissions((prev) => ({
                            ...prev,
                            [moduleKey]: !prev[moduleKey],
                          }))
                        }
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                          enabled
                            ? "border-green-200 bg-green-100 text-green-800"
                            : "border-gray-200 bg-gray-100 text-gray-500 line-through"
                        )}
                      >
                        {PERMISSION_MODULE_LABELS[moduleKey]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  İptal
                </Button>
                <Button type="submit">
                  {editingUser ? "Güncelle" : "Oluştur"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Member Documents Dialog */}
      <MemberDocumentsDialog
        open={documentsDialogOpen}
        onOpenChange={setDocumentsDialogOpen}
        member={
          documentsUser
            ? { id: documentsUser.id, displayName: documentsUser.displayName }
            : null
        }
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Kullanıcıyı Sil"
        description={`${deletingUser?.displayName} adlı kullanıcıyı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`}
        onConfirm={handleDeleteConfirm}
        confirmText="Sil"
        cancelText="İptal"
        variant="destructive"
      />
    </motion.div>
  );
}
