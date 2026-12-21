"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Hexagon, User, Mail, Phone, Lock, Loader2 } from "lucide-react";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

import { cn } from "@/lib/utils";
import { signUpWithEmail } from "@benimkulubum/firebase/auth";
import { db } from "@benimkulubum/firebase/config";
import { useToast } from "@/components/ui/use-toast";
import { logger } from "@/lib/client-logger";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const registerSchema = z
  .object({
    firstName: z
      .string()
      .min(1, "Ad zorunludur")
      .min(2, "Ad en az 2 karakter olmalıdır"),
    lastName: z
      .string()
      .min(1, "Soyad zorunludur")
      .min(2, "Soyad en az 2 karakter olmalıdır"),
    email: z
      .string()
      .min(1, "Email adresi zorunludur")
      .email("Geçerli bir email adresi giriniz"),
    phone: z
      .string()
      .min(1, "Telefon numarası zorunludur")
      .regex(
        /^(\+90|0)?[5][0-9]{9}$/,
        "Geçerli bir Türkiye telefon numarası giriniz (örn: 05XX XXX XX XX)"
      ),
    password: z
      .string()
      .min(6, "Şifre en az 6 karakter olmalıdır"),
    passwordConfirm: z
      .string()
      .min(1, "Şifre tekrarı zorunludur"),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: "Şifreler eşleşmiyor",
    path: ["passwordConfirm"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3 } },
};

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
      passwordConfirm: "",
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    setIsSubmitting(true);
    logger.info("Kayıt işlemi başlatıldı", { email: values.email });
    try {
      const credential = await signUpWithEmail(values.email, values.password);
      const uid = credential.user.uid;
      logger.info("Firebase Auth kullanıcı oluşturuldu", { uid });

      logger.debug("Firestore kullanıcı belgesi oluşturuluyor", { uid });
      const userDocRef = doc(db, "users", uid);
      await setDoc(userDocRef, {
        uid,
        email: values.email,
        displayName: `${values.firstName} ${values.lastName}`,
        phone: values.phone,
        role: "MEMBER",
        clubId: "",
        isActive: true,
        createdAt: serverTimestamp(),
      });
      logger.info("Firestore kullanıcı belgesi oluşturuldu", { uid });

      toast({
        title: "Başarılı",
        description: "Hesabınız oluşturuldu, yönlendiriliyorsunuz...",
      });

      router.push("/member");
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Kayıt olurken bir hata oluştu";
      logger.error("Kayıt hatası", { error: errorMessage, email: values.email });
      toast({
        title: "Hata",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="w-full max-w-md mx-auto px-4"
    >
      <Card>
        <CardHeader className="text-center space-y-2">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.3 }}
            className="flex justify-center"
          >
            <div
              className={cn(
                "w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center"
              )}
            >
              <Hexagon className="h-8 w-8 text-primary" />
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.3 }}
          >
            <CardTitle className="text-2xl font-bold">Kayıt Ol</CardTitle>
            <CardDescription className="mt-1">
              BenimKulübüm hesabı oluşturun
            </CardDescription>
          </motion.div>
        </CardHeader>

        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <motion.div
                className="space-y-4"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
              >
                <div className="grid grid-cols-2 gap-4">
                  <motion.div variants={itemVariants}>
                    <FormField
                      control={form.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Ad</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input
                                placeholder="Adınız"
                                className="pl-10"
                                {...field}
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </motion.div>

                  <motion.div variants={itemVariants}>
                    <FormField
                      control={form.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Soyad</FormLabel>
                          <FormControl>
                            <Input placeholder="Soyadınız" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </motion.div>
                </div>

                <motion.div variants={itemVariants}>
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              placeholder="örnek@email.com"
                              type="email"
                              className="pl-10"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>

                <motion.div variants={itemVariants}>
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Telefon</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              placeholder="05XX XXX XX XX"
                              type="tel"
                              className="pl-10"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>

                <motion.div variants={itemVariants}>
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Şifre</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              placeholder="En az 6 karakter"
                              type="password"
                              className="pl-10"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>

                <motion.div variants={itemVariants}>
                  <FormField
                    control={form.control}
                    name="passwordConfirm"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Şifre Tekrar</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              placeholder="Şifrenizi tekrar giriniz"
                              type="password"
                              className="pl-10"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>

                <motion.div variants={itemVariants}>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Kayıt yapılıyor...
                      </>
                    ) : (
                      "Kayıt Ol"
                    )}
                  </Button>
                </motion.div>
              </motion.div>
            </form>
          </Form>
        </CardContent>

        <CardFooter className="justify-center">
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7, duration: 0.3 }}
            className="text-sm text-muted-foreground"
          >
            Zaten hesabınız var mı?{" "}
            <Link
              href="/login"
              className="text-primary font-medium hover:underline"
            >
              Giriş Yap
            </Link>
          </motion.p>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
