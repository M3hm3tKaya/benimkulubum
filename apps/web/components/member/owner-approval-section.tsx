"use client";

import { useState } from "react";
import { CheckCircle, XCircle, Clock, MapPin, Hexagon, User, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface OwnerApprovalAppointment {
  id: string;
  riderName: string;
  horseName: string;
  date: string;
  time: string;
  arena: string;
}

interface OwnerApprovalSectionProps {
  appointments: OwnerApprovalAppointment[];
  onApprove: (aptId: string) => void;
  onReject: (aptId: string, reason: string) => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function OwnerApprovalSection({
  appointments,
  onApprove,
  onReject,
}: OwnerApprovalSectionProps) {
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  if (appointments.length === 0) return null;

  const handleRejectClick = (aptId: string) => {
    if (rejectingId === aptId) {
      // Already open, close it
      setRejectingId(null);
      setRejectReason("");
    } else {
      setRejectingId(aptId);
      setRejectReason("");
    }
  };

  const handleRejectConfirm = (aptId: string) => {
    onReject(aptId, rejectReason.trim());
    setRejectingId(null);
    setRejectReason("");
  };

  return (
    <Card className="border-amber-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Info className="h-5 w-5 text-amber-500" />
          At Sahibi Onay Talepleri
          <Badge
            variant="outline"
            className="ml-2 text-xs bg-amber-100 text-amber-800 border-amber-200"
          >
            {appointments.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {appointments.map((apt) => (
            <div
              key={apt.id}
              className="rounded-lg border border-amber-200 bg-amber-50 p-4"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-sm font-medium">{apt.riderName}</span>
                    <Badge
                      variant="outline"
                      className="text-[10px] bg-amber-100 text-amber-800 border-amber-200"
                    >
                      Sahip Onayi Bekliyor
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {apt.date} {apt.time}
                    </span>
                    <span className="flex items-center gap-1">
                      <Hexagon className="h-3 w-3" />
                      {apt.horseName}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {apt.arena}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    className="gap-1.5 bg-green-600 hover:bg-green-700"
                    onClick={() => onApprove(apt.id)}
                  >
                    <CheckCircle className="h-4 w-4" />
                    Onayla
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    className="gap-1.5"
                    onClick={() => handleRejectClick(apt.id)}
                  >
                    <XCircle className="h-4 w-4" />
                    Reddet
                  </Button>
                </div>
              </div>

              {/* Inline reject reason */}
              {rejectingId === apt.id && (
                <div className="mt-3 space-y-2 border-t border-amber-200 pt-3">
                  <Textarea
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Reddetme nedenini yaziniz..."
                    className="text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setRejectingId(null);
                        setRejectReason("");
                      }}
                    >
                      Vazgec
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleRejectConfirm(apt.id)}
                    >
                      Reddet
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
