"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, type ComponentType } from "react";
import { BookingDetail } from "./Bookings";
import { CheckInScreen, CheckOutScreen } from "./CheckInOut";
import { ExtendScreen } from "./Extend";
import { NewBooking } from "./NewBooking";

/** Lee el código de la reserva de la dirección (?id=). */
function fromQuery(Screen: ComponentType<{ id: string }>) {
  function WithId() {
    return <Screen id={useSearchParams().get("id") ?? ""} />;
  }
  return function BookingRoute() {
    return (
      <Suspense>
        <WithId />
      </Suspense>
    );
  };
}

export const BookingDetailRoute = fromQuery(BookingDetail);
export const CheckInRoute = fromQuery(CheckInScreen);
export const CheckOutRoute = fromQuery(CheckOutScreen);
export const ExtendRoute = fromQuery(ExtendScreen);

function NewBookingFromQuery() {
  return <NewBooking arrival={useSearchParams().get("llegada") ?? undefined} />;
}

export function NewBookingRoute() {
  return (
    <Suspense>
      <NewBookingFromQuery />
    </Suspense>
  );
}
