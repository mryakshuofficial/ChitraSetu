"use client";

import React from "react";
import { useParams } from "next/navigation";
import { GuestEventFlow } from "@/components/guest/guest-event-flow";

export default function GuestEventPage() {
  const params = useParams<{ slug: string }>();
  return <GuestEventFlow slug={params.slug} />;
}
