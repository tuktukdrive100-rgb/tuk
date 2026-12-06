import type { BookingData } from "@/app/Admin/pages/bookings/BookingsPage";
import type { ExportColumn } from "@/app/Admin/components/table/exportCsv";

/** Shared CSV columns for every bookings tab. */
export const bookingExportColumns: ExportColumn<BookingData>[] = [
  { header: "Booking ID", value: (b) => b.bookingId },
  { header: "Name", value: (b) => b.name },
  { header: "Email", value: (b) => b.email },
  { header: "WhatsApp", value: (b) => b.whatsapp },
  { header: "Vehicle Type", value: (b) => b.selectedVehicleName || "Regular" },
  { header: "Tuk Count", value: (b) => b.tukCount },
  { header: "License Count", value: (b) => b.licenseCount },
  { header: "Pickup", value: (b) => b.pickup },
  { header: "Pickup Date", value: (b) => b.pickupDate },
  { header: "Pickup Time", value: (b) => b.pickupTime },
  { header: "Return", value: (b) => b.returnLoc },
  { header: "Return Date", value: (b) => b.returnDate },
  { header: "Return Time", value: (b) => b.returnTime },
  { header: "Rental Price", value: (b) => b.RentalPrice },
  { header: "Coupon", value: (b) => b.couponCode },
  { header: "Status", value: (b) => b.status },
  { header: "Assigned Tuks", value: (b) => b.assignedTuks },
  { header: "Assigned Person", value: (b) => b.assignedPerson },
  { header: "Booked Date", value: (b) => b.createdAt },
];
