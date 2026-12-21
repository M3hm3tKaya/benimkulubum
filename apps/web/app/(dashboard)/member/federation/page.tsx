"use client";

import { motion } from "framer-motion";
import { Globe, ExternalLink, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { useAppointmentSettings } from "@/lib/hooks/use-appointment-settings";

export default function MemberFederationPage() {
  const { settings, loading } = useAppointmentSettings();
  const iframeUrl = settings.federationIframeUrl;

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton variant="card" count={1} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-6"
    >
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <motion.h1
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-2xl font-bold flex items-center gap-2"
          >
            <Globe className="h-6 w-6" />
            Federasyon
          </motion.h1>
          <p className="text-sm text-muted-foreground mt-1">
            Turkiye Binicilik Federasyonu
          </p>
        </div>
        {iframeUrl && (
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button
              variant="outline"
              onClick={() => window.open(iframeUrl, "_blank")}
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              Yeni Sekmede Ac
            </Button>
          </motion.div>
        )}
      </div>

      {iframeUrl ? (
        <>
          {/* Embed warning */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex items-center gap-2 rounded-lg border bg-muted/50 p-3"
          >
            <Info className="h-4 w-4 text-muted-foreground shrink-0" />
            <p className="text-xs text-muted-foreground">
              Sayfa asagida goruntulenemiyorsa site gomulmeye izin vermiyor
              olabilir. Bu durumda &quot;Yeni Sekmede Ac&quot; butonunu
              kullaniniz.
            </p>
          </motion.div>

          {/* Iframe */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <iframe
              src={iframeUrl}
              title="Turkiye Binicilik Federasyonu"
              className="w-full rounded-lg border"
              style={{ height: "70vh" }}
            />
          </motion.div>
        </>
      ) : (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={Globe}
              title="Federasyon adresi tanimlanmamis"
              description="Federasyon sayfasi adresi kulup ayarlarindan tanimlanmalidir. Lutfen kulup yonetimi ile iletisime geciniz."
            />
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
}
